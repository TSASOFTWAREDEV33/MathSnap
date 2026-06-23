import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, Text, ScrollView } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AccessibleScreen } from '../src/components/AccessibleScreen';
import { VoiceButton } from '../src/components/VoiceButton';
import { parseCommand } from '../src/voice/commandParser';
import { useVoiceAgent } from '../src/voice/VoiceAgentContext';

const RATES: { label: string; value: number }[] = [
  { label: 'Slow', value: 0.4 },
  { label: 'Normal', value: 0.55 },
  { label: 'Fast', value: 0.7 },
];

const ANNOUNCEMENT =
  'Settings. Say: speech slow, speech normal, or speech fast to change voice speed. Say go home when you are done.';

export default function SettingsScreen() {
  const { announce, ttsRate, changeTTSRate } = useVoiceAgent();
  const [verbosity, setVerbosity] = useState<'brief' | 'detailed'>('detailed');

  useEffect(() => {
    AsyncStorage.getItem('mv_verbosity').then((v) => {
      if (v === 'brief' || v === 'detailed') setVerbosity(v);
    });
  }, []);

  const currentRateLabel =
    RATES.find((r) => Math.abs(r.value - ttsRate) < 0.05)?.label ?? 'Normal';

  const handleTranscript = useCallback(
    async (transcript: string) => {
      const norm = transcript.toLowerCase();

      if (norm.includes('slow')) {
        await changeTTSRate(0.4);
        await announce('Speech speed set to slow.', 'interrupt');
        return;
      }
      if (norm.includes('fast')) {
        await changeTTSRate(0.7);
        await announce('Speech speed set to fast.', 'interrupt');
        return;
      }
      if (norm.includes('normal') || norm.includes('medium') || norm.includes('default')) {
        await changeTTSRate(0.55);
        await announce('Speech speed set to normal.', 'interrupt');
        return;
      }
      if (norm.includes('brief') || norm.includes('short')) {
        setVerbosity('brief');
        await AsyncStorage.setItem('mv_verbosity', 'brief');
        await announce('Readback set to brief.', 'interrupt');
        return;
      }
      if (norm.includes('detailed') || norm.includes('full') || norm.includes('verbose')) {
        setVerbosity('detailed');
        await AsyncStorage.setItem('mv_verbosity', 'detailed');
        await announce('Readback set to detailed.', 'interrupt');
        return;
      }

      const parsed = parseCommand(transcript, 'settings');
      if (parsed.type === 'command') {
        switch (parsed.command) {
          case 'go_back':
          case 'go_home':
            router.push('/home');
            break;
          case 'help':
            await announce(
              'Say speech slow, normal, or fast to change voice speed. Say brief or detailed to change how much I read back. Say go home when done.',
              'interrupt'
            );
            break;
        }
      } else {
        await announce('I did not recognize that. Say: speech slow, normal, or fast.', 'interrupt');
      }
    },
    [announce, changeTTSRate]
  );

  return (
    <AccessibleScreen announcement={ANNOUNCEMENT}>
      <ScrollView style={styles.content}>
        <Text style={styles.sectionTitle}>Voice Speed</Text>
        <Text style={styles.current}>Current: {currentRateLabel}</Text>
        {RATES.map((r) => {
          const active = Math.abs(r.value - ttsRate) < 0.05;
          return (
            <View key={r.label} style={[styles.option, active && styles.optionActive]}>
              <Text style={[styles.optionText, active && styles.optionTextActive]}>
                {r.label}
              </Text>
              {active && <Text style={styles.activeCheck}>✓</Text>}
            </View>
          );
        })}

        <Text style={[styles.sectionTitle, styles.mt]}>Readback Verbosity</Text>
        <Text style={styles.current}>Current: {verbosity.charAt(0).toUpperCase() + verbosity.slice(1)}</Text>
        {(['brief', 'detailed'] as const).map((v) => (
          <View key={v} style={[styles.option, v === verbosity && styles.optionActive]}>
            <Text style={[styles.optionText, v === verbosity && styles.optionTextActive]}>
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </Text>
            {v === verbosity && <Text style={styles.activeCheck}>✓</Text>}
          </View>
        ))}
      </ScrollView>
      <View style={styles.voiceArea}>
        <VoiceButton
          onTranscript={handleTranscript}
          screenHint="speech slow, normal, fast, brief, detailed, go home"
        />
      </View>
    </AccessibleScreen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, padding: 24 },
  sectionTitle: {
    color: '#4a6080',
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  current: { color: '#6b8cae', fontSize: 13, marginBottom: 14 },
  mt: { marginTop: 32 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#0d1f3c',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  optionActive: { borderColor: '#1a6bdb' },
  optionText: { color: '#8899b0', fontSize: 17, flex: 1 },
  optionTextActive: { color: '#ffffff', fontWeight: '600' },
  activeCheck: { color: '#1a6bdb', fontSize: 18, fontWeight: '700' },
  voiceArea: { height: 200 },
});
