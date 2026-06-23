import { useCallback, useEffect } from 'react';
import { StyleSheet, View, Text, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { AccessibleScreen } from '../src/components/AccessibleScreen';
import { VoiceButton } from '../src/components/VoiceButton';
import { parseCommand } from '../src/voice/commandParser';
import { useVoiceAgent } from '../src/voice/VoiceAgentContext';
import { appState } from '../src/state';

const ANNOUNCEMENT = 'Solution review. I will read your solution aloud now.';

export default function ReviewScreen() {
  const { announce } = useVoiceAgent();
  const { problem, steps } = appState;

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!steps || steps.length === 0) {
        await announce('No steps to review. Please go back and add your solution steps.', 'interrupt');
        return;
      }
      const readback = steps.map((s, i) => `Step ${i + 1}. ${s.readable}`).join('. ');
      await announce(readback, 'queue');
      await announce('End of solution. Say: export as PDF, read again, or start over.', 'queue');
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const handleTranscript = useCallback(
    async (transcript: string) => {
      const parsed = parseCommand(transcript, 'review');
      if (parsed.type === 'command') {
        switch (parsed.command) {
          case 'export_pdf':
            await announce('Generating your PDF now.', 'interrupt');
            router.push('/export');
            break;
          case 'read_again': {
            if (steps?.length) {
              const readback = steps.map((s, i) => `Step ${i + 1}. ${s.readable}`).join('. ');
              await announce(readback, 'interrupt');
            }
            break;
          }
          case 'start_over':
            router.push('/home');
            break;
          case 'go_back':
            router.back();
            break;
          case 'help':
            await announce(
              'Say: export as PDF to create a shareable document. Say read again to hear your solution. Say start over to go back to the home screen.',
              'interrupt'
            );
            break;
        }
      }
    },
    [steps, announce]
  );

  return (
    <AccessibleScreen announcement={ANNOUNCEMENT}>
      <ScrollView style={styles.content}>
        <Text style={styles.sectionLabel}>Problem</Text>
        <Text style={styles.problemText}>{problem?.problemText ?? ''}</Text>

        <Text style={[styles.sectionLabel, styles.stepsLabel]}>Your Solution</Text>
        {(steps ?? []).map((step, i) => (
          <View key={i} style={styles.stepRow}>
            <Text style={styles.stepNum}>{i + 1}</Text>
            <Text style={styles.stepText}>{step.readable}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={styles.voiceArea}>
        <VoiceButton
          onTranscript={handleTranscript}
          screenHint="export as PDF, read again, start over"
        />
      </View>
    </AccessibleScreen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, padding: 20 },
  sectionLabel: {
    color: '#4a6080',
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  problemText: { color: '#ffffff', fontSize: 18, lineHeight: 28, marginBottom: 24, marginTop: 8 },
  stepsLabel: { marginBottom: 12 },
  stepRow: {
    flexDirection: 'row',
    padding: 14,
    backgroundColor: '#0d1f3c',
    borderRadius: 8,
    marginBottom: 8,
    gap: 12,
    alignItems: 'flex-start',
  },
  stepNum: { color: '#1a6bdb', fontWeight: '700', fontSize: 16, minWidth: 24 },
  stepText: { color: '#ccd6e8', fontSize: 16, flex: 1, lineHeight: 24 },
  voiceArea: { height: 200 },
});
