import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Pressable, View, Text } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { AccessibleScreen } from '../src/components/AccessibleScreen';
import { VoiceButton } from '../src/components/VoiceButton';
import { parseCommand } from '../src/voice/commandParser';
import { useVoiceAgent } from '../src/voice/VoiceAgentContext';
import { analyzeImage } from '../src/services/claude';
import { setCapture } from '../src/state';

const MOCK = process.env.EXPO_PUBLIC_MOCK_AI === 'true';

const ANNOUNCEMENT =
  'Problem capture. Point your camera at the math problem and tap the screen to photograph it. Or say upload to choose a file from your device.';

export default function CaptureScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [busy, setBusy] = useState(false);
  const { announce } = useVoiceAgent();

  useEffect(() => {
    if (mode === 'upload') {
      handleUpload();
    }
  }, []);

  const runAnalysis = useCallback(
    async (uri: string) => {
      setBusy(true);
      await announce('Got it. Analyzing your problem now. This may take a few seconds.', 'interrupt');
      try {
        const problem = await analyzeImage(uri);
        setCapture(uri, problem);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.push('/reading');
      } catch {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        await announce(
          'I had trouble reading that. Say try again to retake, or say upload to choose a different file.',
          'interrupt'
        );
        setBusy(false);
      }
    },
    [announce]
  );

  const handleCapture = useCallback(async () => {
    if (busy) return;
    if (MOCK) {
      // In mock mode, skip real camera and trigger analysis with a placeholder URI
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await runAnalysis('mock://problem.jpg');
      return;
    }
    if (!cameraRef.current) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
    if (photo?.uri) await runAnalysis(photo.uri);
  }, [busy, runAnalysis]);

  const handleUpload = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      await runAnalysis(result.assets[0].uri);
    } catch {
      await announce('Could not open that file. Please try again.', 'interrupt');
    }
  }, [runAnalysis, announce]);

  const handleVoice = useCallback(
    async (transcript: string) => {
      const parsed = parseCommand(transcript, 'capture');
      if (parsed.type === 'command') {
        switch (parsed.command) {
          case 'upload_file':
            await handleUpload();
            break;
          case 'retry':
            await announce('Ready to retake. Tap the screen to photograph the problem.', 'interrupt');
            break;
          case 'go_back':
            router.back();
            break;
          case 'help':
            await announce(
              'Tap the screen to photograph the problem. Say upload to choose a file instead. Say go back to return to the home screen.',
              'interrupt'
            );
            break;
        }
      }
    },
    [handleUpload, announce]
  );

  if (MOCK) {
    return (
      <AccessibleScreen announcement={ANNOUNCEMENT}>
        <Pressable
          style={styles.mockCapture}
          onPress={handleCapture}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="Tap to capture mock problem"
        >
          <Text style={styles.mockText}>{busy ? 'Analyzing...' : 'Tap to capture (mock mode)'}</Text>
          <Text style={styles.mockSub}>EXPO_PUBLIC_MOCK_AI=true</Text>
        </Pressable>
        <View style={styles.voiceRow}>
          <VoiceButton onTranscript={handleVoice} screenHint="upload, go back, help" disabled={busy} />
        </View>
      </AccessibleScreen>
    );
  }

  if (!permission) return <View style={styles.bg} />;

  if (!permission.granted) {
    return (
      <AccessibleScreen announcement="Camera permission required. Tap to allow camera access.">
        <Pressable
          style={styles.permBtn}
          onPress={requestPermission}
          accessibilityRole="button"
          accessibilityLabel="Allow camera access"
        >
          <Text style={styles.permText}>Allow Camera Access</Text>
        </Pressable>
      </AccessibleScreen>
    );
  }

  return (
    <AccessibleScreen announcement={ANNOUNCEMENT}>
      <Pressable
        style={styles.cameraArea}
        onPress={handleCapture}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Camera viewfinder. Tap to photograph the problem."
      >
        <CameraView ref={cameraRef} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} facing="back" />
        {busy && (
          <View style={styles.overlay}>
            <Text style={styles.overlayText}>Analyzing...</Text>
          </View>
        )}
      </Pressable>
      <View style={styles.voiceRow}>
        <VoiceButton onTranscript={handleVoice} screenHint="upload, go back, help" disabled={busy} />
      </View>
    </AccessibleScreen>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#0a1628' },
  cameraArea: { flex: 3 },
  voiceRow: { flex: 1 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayText: { color: '#fff', fontSize: 22, fontWeight: '600' },
  permBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0a1628',
  },
  permText: { color: '#ffffff', fontSize: 20 },
  mockCapture: {
    flex: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0d1f3c',
    borderBottomWidth: 1,
    borderBottomColor: '#1a3a6b',
  },
  mockText: { color: '#6b8cae', fontSize: 22, fontWeight: '600' },
  mockSub: { color: '#2a4060', fontSize: 13, marginTop: 8 },
});
