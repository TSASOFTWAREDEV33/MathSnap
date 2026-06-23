import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatMathForSpeech } from '../voice/mathReader';

type Priority = 'interrupt' | 'queue';

interface QueueItem {
  text: string;
  resolve: () => void;
}

const queue: QueueItem[] = [];
let active = false;
let currentRate = 0.55;
// Generation counter: incremented on interrupt so stale onStopped callbacks don't flip `active`.
let gen = 0;

AsyncStorage.getItem('tts_rate')
  .then((v) => { if (v) currentRate = parseFloat(v); })
  .catch(() => {});

function processNext(): void {
  if (active || queue.length === 0) return;
  const item = queue.shift()!;
  active = true;
  const myGen = gen;

  const done = () => {
    item.resolve();
    // Only update shared state if we're still the active generation.
    if (gen === myGen) {
      active = false;
      processNext();
    }
  };

  Speech.speak(item.text, {
    rate: currentRate,
    onDone: done,
    onStopped: done,
    onError: done,
  });
}

export function speak(text: string, priority: Priority = 'queue'): Promise<void> {
  const formatted = formatMathForSpeech(text);
  return new Promise((resolve) => {
    if (priority === 'interrupt') {
      gen++; // Invalidate any in-flight onStopped callbacks.
      Speech.stop();
      queue.length = 0;
      active = false;
    }
    queue.push({ text: formatted, resolve });
    processNext();
  });
}

export function stopAll(): void {
  gen++;
  Speech.stop();
  queue.length = 0;
  active = false;
}

export async function setRate(rate: number): Promise<void> {
  currentRate = rate;
  await AsyncStorage.setItem('tts_rate', String(rate));
}

export async function getRate(): Promise<number> {
  try {
    const v = await AsyncStorage.getItem('tts_rate');
    return v ? parseFloat(v) : 0.55;
  } catch {
    return 0.55;
  }
}
