import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, Text, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { AccessibleScreen } from '../src/components/AccessibleScreen';
import { VoiceButton } from '../src/components/VoiceButton';
import { parseCommand } from '../src/voice/commandParser';
import { useVoiceAgent } from '../src/voice/VoiceAgentContext';
import { getAllSolutions } from '../src/services/storage';
import { appState, setSteps } from '../src/state';
import type { SavedSolution } from '../src/types';

const ANNOUNCEMENT = 'My solutions. Loading your saved work.';

export default function HistoryScreen() {
  const { announce } = useVoiceAgent();
  const [solutions, setSolutions] = useState<SavedSolution[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getAllSolutions().then(async (list) => {
      setSolutions(list);
      setLoaded(true);

      if (list.length === 0) {
        await announce(
          'You have no saved solutions yet. Go back and solve a problem to save it.',
          'interrupt'
        );
      } else {
        const listing = list
          .map((s, i) => {
            const date = new Date(s.savedAt).toLocaleDateString('en-US', { weekday: 'long' });
            return `Solution ${i + 1}: ${s.title}, saved ${date}`;
          })
          .join('. ');
        await announce(
          `You have ${list.length} saved solution${list.length === 1 ? '' : 's'}. ${listing}. Say the number to open one.`,
          'interrupt'
        );
      }
    });
  }, []);

  const handleTranscript = useCallback(
    async (transcript: string) => {
      // Check if the user said a number
      const match = transcript.match(/\b(\d+)\b/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num >= 1 && num <= solutions.length) {
          const solution = solutions[num - 1];
          appState.problem = solution.problem;
          setSteps(solution.steps);
          await announce(`Opening solution ${num}: ${solution.title}`, 'interrupt');
          router.push('/review');
          return;
        }
      }

      const parsed = parseCommand(transcript, 'history');
      if (parsed.type === 'command') {
        switch (parsed.command) {
          case 'go_back':
          case 'go_home':
            router.push('/home');
            break;
          case 'help':
            await announce(
              `Say a number from 1 to ${solutions.length} to open that solution. Say go home to return to the main screen.`,
              'interrupt'
            );
            break;
        }
      } else {
        await announce('Say a number to open a solution, or say go home.', 'interrupt');
      }
    },
    [solutions, announce]
  );

  return (
    <AccessibleScreen announcement={ANNOUNCEMENT}>
      <ScrollView style={styles.list}>
        <Text style={styles.header}>Saved Solutions ({solutions.length})</Text>
        {solutions.map((s, i) => (
          <View key={s.id} style={styles.card}>
            <Text style={styles.cardNum}>{i + 1}</Text>
            <View>
              <Text style={styles.cardTitle}>{s.title}</Text>
              <Text style={styles.cardDate}>
                {new Date(s.savedAt).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </Text>
            </View>
          </View>
        ))}
        {loaded && solutions.length === 0 && (
          <Text style={styles.empty}>No saved solutions yet</Text>
        )}
      </ScrollView>
      <View style={styles.voiceArea}>
        <VoiceButton
          onTranscript={handleTranscript}
          screenHint="say a number to open, go home"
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
    marginBottom: 16,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#0d1f3c',
    borderRadius: 10,
    padding: 16,
    marginBottom: 10,
    gap: 16,
    alignItems: 'center',
  },
  cardNum: { fontSize: 26, fontWeight: '700', color: '#1a6bdb', minWidth: 36 },
  cardTitle: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
  cardDate: { color: '#4a6080', fontSize: 13, marginTop: 4 },
  empty: {
    color: '#2a4060',
    textAlign: 'center',
    marginTop: 60,
    fontSize: 16,
    lineHeight: 26,
  },
  voiceArea: { height: 200 },
});
