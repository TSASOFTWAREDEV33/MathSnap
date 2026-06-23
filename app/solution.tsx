import { useCallback, useState } from 'react';
import { StyleSheet, View, Text, ScrollView } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AccessibleScreen } from '../src/components/AccessibleScreen';
import { VoiceButton } from '../src/components/VoiceButton';
import { parseCommand } from '../src/voice/commandParser';
import { useVoiceAgent } from '../src/voice/VoiceAgentContext';
import { formatStep } from '../src/services/claude';
import { appState, setSteps } from '../src/state';
import type { SolutionStep } from '../src/types';

const ANNOUNCEMENT =
  'Solution entry. Tap to speak each step of your solution. Say I am done when you finish.';

export default function SolutionScreen() {
  const { announce } = useVoiceAgent();
  const [steps, setLocalSteps] = useState<SolutionStep[]>([]);
  const [processing, setProcessing] = useState(false);

  const addStep = useCallback(
    async (transcript: string) => {
      const problem = appState.problem;
      if (!problem) return;
      setProcessing(true);
      try {
        const formatted = await formatStep(transcript, problem.problemText);
        const next = [...steps, formatted];
        setLocalSteps(next);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await announce(`Step ${next.length}: ${formatted.readable}`, 'interrupt');
      } catch {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        await announce("I couldn't format that step. Please try again.", 'interrupt');
      } finally {
        setProcessing(false);
      }
    },
    [steps, announce]
  );

  const handleTranscript = useCallback(
    async (transcript: string) => {
      const parsed = parseCommand(transcript, 'solution');

      if (parsed.type === 'command') {
        switch (parsed.command) {
          case 'undo_that':
            if (steps.length > 0) {
              const next = steps.slice(0, -1);
              setLocalSteps(next);
              await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              await announce(
                `Removed step ${steps.length}. You now have ${next.length} step${next.length === 1 ? '' : 's'}.`,
                'interrupt'
              );
            } else {
              await announce('No steps to remove.', 'interrupt');
            }
            break;

          case 'read_back':
            if (steps.length === 0) {
              await announce('No steps recorded yet. Tap to speak your first step.', 'interrupt');
            } else {
              const readback = steps.map((s, i) => `Step ${i + 1}: ${s.readable}`).join('. ');
              await announce(readback, 'interrupt');
            }
            break;

          case 'im_done':
            if (steps.length === 0) {
              await announce(
                'You have no steps yet. Please speak at least one step, or say start over to return home.',
                'interrupt'
              );
            } else {
              setSteps(steps);
              await announce(
                `Great work. You recorded ${steps.length} step${steps.length === 1 ? '' : 's'}. Opening your solution review.`,
                'interrupt'
              );
              router.push('/review');
            }
            break;

          case 'start_over':
            setLocalSteps([]);
            await announce('Cleared all steps. Tap to start again.', 'interrupt');
            break;

          case 'go_back':
            router.back();
            break;

          case 'help':
            await announce(
              'Tap to speak each step of your work. Say undo that to remove the last step. Say read back my work to hear your steps so far. Say I am done when you are finished.',
              'interrupt'
            );
            break;

          default:
            // Unknown command — treat as freeform math input
            await addStep(transcript);
        }
      } else if (parsed.type === 'freeform') {
        await addStep(parsed.text);
      } else {
        await announce("I didn't catch that. Tap to try again.", 'interrupt');
      }
    },
    [steps, addStep, announce]
  );

  return (
    <AccessibleScreen announcement={ANNOUNCEMENT}>
      <ScrollView style={styles.list}>
        <Text style={styles.header}>Your Steps ({steps.length})</Text>
        {steps.map((step, i) => (
          <View key={i} style={styles.stepRow}>
            <Text style={styles.stepNum}>{i + 1}</Text>
            <Text style={styles.stepText}>{step.readable}</Text>
          </View>
        ))}
        {steps.length === 0 && (
          <Text style={styles.empty}>Tap the button below to speak your first step</Text>
        )}
      </ScrollView>
      <View style={styles.voiceArea}>
        <VoiceButton
          onTranscript={handleTranscript}
          screenHint="speak a step, undo that, read back my work, I'm done, help"
          disabled={processing}
        />
      </View>
    </AccessibleScreen>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, padding: 20 },
  header: {
    color: '#4a6080',
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 14,
  },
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
  empty: {
    color: '#2a4060',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 48,
    lineHeight: 26,
  },
  voiceArea: { height: 200 },
});
