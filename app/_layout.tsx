import { Stack } from 'expo-router';
import { VoiceAgentProvider } from '../src/voice/VoiceAgentContext';

export default function RootLayout() {
  return (
    <VoiceAgentProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'none',
          contentStyle: { backgroundColor: '#0a1628' },
        }}
      />
    </VoiceAgentProvider>
  );
}
