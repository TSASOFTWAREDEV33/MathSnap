import { useCallback } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { router } from 'expo-router';
import { AccessibleScreen } from '../src/components/AccessibleScreen';
import { VoiceButton } from '../src/components/VoiceButton';
import { parseCommand, getScreenHelp } from '../src/voice/commandParser';
import { useVoiceAgent } from '../src/voice/VoiceAgentContext';

const ANNOUNCEMENT =
  'Home. Say: new problem, my solutions, settings, or help. Tap to speak.';

const HELP_SCRIPT =
  'You can say: new problem to photograph or upload a math problem. My solutions to see your saved work. Settings to change voice options. Or help to hear this list again.';

export default function HomeScreen() {
  const { announce } = useVoiceAgent();

  const handleTranscript = useCallback(
    async (transcript: string) => {
      const parsed = parseCommand(transcript, 'home');

      if (parsed.type === 'command') {
        switch (parsed.command) {
          case 'new_problem':
          case 'open_camera':
            await announce('Opening camera now.', 'interrupt');
            router.push('/capture');
            break;
          case 'upload_file':
            await announce('Opening file picker now.', 'interrupt');
            router.push({ pathname: '/capture', params: { mode: 'upload' } });
            break;
          case 'my_solutions':
            await announce('Opening your saved solutions.', 'interrupt');
            router.push('/history');
            break;
          case 'settings':
            await announce('Opening settings.', 'interrupt');
            router.push('/settings');
            break;
          case 'help':
            await announce(HELP_SCRIPT, 'interrupt');
            break;
          default:
            await announce('I did not recognize that command. Tap to try again.', 'interrupt');
        }
      } else {
        await announce(
          'I did not recognize that command. Say: new problem, my solutions, settings, or help.',
          'interrupt'
        );
      }
    },
    [announce]
  );

  return (
    <AccessibleScreen announcement={ANNOUNCEMENT}>
      <VoiceButton onTranscript={handleTranscript} screenHint={getScreenHelp('home')} />
      <View style={styles.options} pointerEvents="none">
        <Text style={styles.optLabel}>Say a command:</Text>
        {['New Problem', 'My Solutions', 'Settings', 'Help'].map((cmd) => (
          <Text key={cmd} style={styles.option}>
            {cmd}
          </Text>
        ))}
      </View>
    </AccessibleScreen>
  );
}

const styles = StyleSheet.create({
  options: {
    position: 'absolute',
    bottom: 52,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  optLabel: { color: '#2a4060', fontSize: 12, marginBottom: 10, letterSpacing: 1 },
  option: { color: '#4a6080', fontSize: 17, marginVertical: 3 },
});
