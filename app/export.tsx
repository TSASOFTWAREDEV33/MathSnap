import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { AccessibleScreen } from '../src/components/AccessibleScreen';
import { VoiceButton } from '../src/components/VoiceButton';
import { parseCommand } from '../src/voice/commandParser';
import { useVoiceAgent } from '../src/voice/VoiceAgentContext';
import { generatePDF } from '../src/services/pdf';
import { saveSolution } from '../src/services/storage';
import { appState } from '../src/state';
import type { SavedSolution } from '../src/types';

const ANNOUNCEMENT = 'Export screen. Generating your PDF. Please wait.';

export default function ExportScreen() {
  const { announce } = useVoiceAgent();
  const [pdfUri, setPdfUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      const { problem, steps } = appState;
      if (!problem || !steps?.length) {
        await announce('Nothing to export. Please go back and complete your solution first.', 'interrupt');
        setLoading(false);
        return;
      }
      try {
        const uri = await generatePDF(problem, steps);
        setPdfUri(uri);
        await announce(
          'Your PDF is ready. Say share to send it, or say save to keep it on your device.',
          'interrupt'
        );
      } catch {
        await announce('Could not generate the PDF. Please go back and try again.', 'interrupt');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleShare = useCallback(async () => {
    if (!pdfUri) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await Sharing.shareAsync(pdfUri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Share your Math Solution',
      });
    } catch {
      await announce('Could not open the share sheet. Please try again.', 'interrupt');
    }
  }, [pdfUri, announce]);

  const handleSave = useCallback(async () => {
    if (!pdfUri || !appState.problem || saved) return;
    const solution: SavedSolution = {
      id: Date.now().toString(),
      title: appState.problem.problemType.replace(/_/g, ' '),
      savedAt: new Date().toISOString(),
      problem: appState.problem,
      steps: appState.steps ?? [],
    };
    await saveSolution(solution);
    setSaved(true);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await announce(
      'Solution saved to your history. Say share to send the PDF, or say go home to start a new problem.',
      'interrupt'
    );
  }, [pdfUri, saved, announce]);

  const handleTranscript = useCallback(
    async (transcript: string) => {
      const parsed = parseCommand(transcript, 'export');
      if (parsed.type === 'command') {
        switch (parsed.command) {
          case 'share':
            await handleShare();
            break;
          case 'save':
            await handleSave();
            break;
          case 'go_home':
          case 'go_back':
            router.push('/home');
            break;
          case 'help':
            await announce(
              'Say share to send the PDF via email or messages. Say save to store it in your solutions. Say go home to start a new problem.',
              'interrupt'
            );
            break;
        }
      }
    },
    [handleShare, handleSave, announce]
  );

  return (
    <AccessibleScreen announcement={ANNOUNCEMENT}>
      <View style={styles.center}>
        {loading ? (
          <>
            <ActivityIndicator color="#6b8cae" size="large" />
            <Text style={styles.loadingText}>Creating PDF...</Text>
          </>
        ) : pdfUri ? (
          <>
            <Text style={styles.checkmark}>✓</Text>
            <Text style={styles.readyText}>PDF Ready</Text>
            {saved && <Text style={styles.savedBadge}>Saved to History</Text>}
            <Text style={styles.hint}>Say "share" or "save"</Text>
          </>
        ) : (
          <Text style={styles.errorText}>PDF generation failed</Text>
        )}
      </View>
      <View style={styles.voiceArea}>
        <VoiceButton
          onTranscript={handleTranscript}
          screenHint="share, save, go home"
          disabled={loading}
        />
      </View>
    </AccessibleScreen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: '#6b8cae', fontSize: 18 },
  checkmark: { fontSize: 64, color: '#38a169' },
  readyText: { fontSize: 28, fontWeight: '700', color: '#ffffff' },
  savedBadge: {
    color: '#38a169',
    fontSize: 14,
    backgroundColor: '#1a3a2a',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  hint: { color: '#4a6080', fontSize: 16 },
  errorText: { color: '#c53030', fontSize: 18 },
  voiceArea: { height: 200 },
});
