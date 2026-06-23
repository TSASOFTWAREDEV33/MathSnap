import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AccessibleScreen } from '../src/components/AccessibleScreen';
import { VoiceButton } from '../src/components/VoiceButton';
import { parseCommand } from '../src/voice/commandParser';
import { useVoiceAgent } from '../src/voice/VoiceAgentContext';
import { autoSolve } from '../src/services/claude';
import { appState, setSteps } from '../src/state';

const ANNOUNCEMENT = 'Reading your problem now.';

export default function ReadingScreen() {
  const { announce } = useVoiceAgent();
  const [solving, setSolving] = useState(false);
  const problem = appState.problem;

  useEffect(() => {
    if (!problem) {
      announce('No problem found. Please go back and capture a math problem.', 'interrupt');
      return;
    }
    announce(
      `I found: ${problem.problemText}. Would you like me to solve it, or would you like to solve it yourself? Say: solve it for me, or I will solve it.`,
      'interrupt'
    );
  }, []);

  const handleAutoSolve = useCallback(async () => {
    if (!problem) return;
    setSolving(true);
    await announce('Solving the problem now. Please wait a moment.', 'interrupt');
    try {
      const steps = await autoSolve(problem);
      setSteps(steps);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.push('/review');
    } catch {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      await announce('I had trouble solving that. Please try again.', 'interrupt');
      setSolving(false);
    }
  }, [problem, announce]);

  const handleTranscript = useCallback(
    async (transcript: string) => {
      const parsed = parseCommand(transcript, 'reading');
      if (parsed.type === 'command') {
        switch (parsed.command) {
          case 'solve_for_me':
            await handleAutoSolve();
            break;
          case 'ill_solve_it':
            setSteps([]);
            await announce(
              "Let's work through it together. I'll open the solution screen.",
              'interrupt'
            );
            router.push('/solution');
            break;
          case 'read_again':
            if (problem) await announce(problem.problemText, 'interrupt');
            break;
          case 'describe_diagram':
            if (problem?.diagramDescription) {
              await announce(problem.diagramDescription, 'interrupt');
            } else {
              await announce('No diagram was detected in this problem.', 'interrupt');
            }
            break;
          case 'go_back':
            router.back();
            break;
          case 'help':
            await announce(
              'Say: solve it for me to have me solve it. Say I will solve it to work through it yourself. Say read again to hear the problem again. Say describe the diagram if there is a diagram.',
              'interrupt'
            );
            break;
        }
      }
    },
    [problem, handleAutoSolve, announce]
  );

  return (
    <AccessibleScreen announcement={ANNOUNCEMENT}>
      <View style={styles.problemBox}>
        <Text style={styles.label}>Problem</Text>
        <Text style={styles.problemText}>{problem?.problemText ?? 'No problem loaded'}</Text>
        {problem?.problemType && (
          <Text style={styles.typeTag}>{problem.problemType.replace(/_/g, ' ')}</Text>
        )}
      </View>

      {solving ? (
        <View style={styles.center}>
          <ActivityIndicator color="#6b8cae" size="large" />
          <Text style={styles.solvingText}>Solving...</Text>
        </View>
      ) : (
        <VoiceButton
          onTranscript={handleTranscript}
          screenHint="solve it for me, I'll solve it, read again, describe the diagram"
        />
      )}
    </AccessibleScreen>
  );
}

const styles = StyleSheet.create({
  problemBox: {
    padding: 24,
    backgroundColor: '#0d1f3c',
    borderBottomWidth: 1,
    borderBottomColor: '#1a3a6b',
  },
  label: { color: '#4a6080', fontSize: 11, letterSpacing: 1.5, marginBottom: 10, textTransform: 'uppercase' },
  problemText: { color: '#ffffff', fontSize: 20, lineHeight: 32 },
  typeTag: { color: '#4a6080', fontSize: 13, marginTop: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  solvingText: { color: '#6b8cae', fontSize: 17 },
});
