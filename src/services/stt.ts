import { Audio } from 'expo-av';
import { getMockTranscript } from '../mocks/mockWhisper';

const MOCK = process.env.EXPO_PUBLIC_MOCK_AI === 'true';
const OPENAI_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY ?? '';
const WHISPER_PROMPT =
  'mathematics equation algebra quadratic fraction integral derivative squared cubed plus minus times divide equals';

let recording: Audio.Recording | null = null;

export async function startRecording(): Promise<void> {
  if (MOCK) return;
  const { status } = await Audio.requestPermissionsAsync();
  if (status !== 'granted') throw new Error('Microphone permission denied');
  await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
  const { recording: rec } = await Audio.Recording.createAsync(
    Audio.RecordingOptionsPresets.HIGH_QUALITY
  );
  recording = rec;
}

export async function stopRecordingAndTranscribe(): Promise<string> {
  if (MOCK) {
    await new Promise((r) => setTimeout(r, 800));
    return getMockTranscript();
  }

  if (!recording) throw new Error('No active recording');
  await recording.stopAndUnloadAsync();
  const uri = recording.getURI();
  recording = null;
  if (!uri) throw new Error('No recording URI');

  const formData = new FormData();
  formData.append('file', { uri, type: 'audio/m4a', name: 'recording.m4a' } as unknown as Blob);
  formData.append('model', 'whisper-1');
  formData.append('language', 'en');
  formData.append('prompt', WHISPER_PROMPT);

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${OPENAI_KEY}` },
    body: formData,
  });

  const result = await response.json() as { text?: string; error?: { message: string } };
  if (!response.ok) throw new Error(result.error?.message ?? 'Transcription failed');
  return result.text ?? '';
}

export function cancelRecording(): void {
  if (recording) {
    recording.stopAndUnloadAsync().catch(() => {});
    recording = null;
  }
}
