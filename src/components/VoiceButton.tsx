import React from 'react';
import { Pressable, StyleSheet, View, Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useVoiceAgent } from '../voice/VoiceAgentContext';

interface Props {
  onTranscript: (transcript: string) => void;
  screenHint?: string;
  disabled?: boolean;
}

// Full-screen tap-to-speak button.
// First tap → starts recording (haptic + audio state).
// Second tap → stops recording, transcribes, calls onTranscript.
export function VoiceButton({ onTranscript, screenHint, disabled = false }: Props) {
  const { voiceState, announce, beginListening, finishListening } = useVoiceAgent();

  const isListening = voiceState === 'listening';
  const isProcessing = voiceState === 'processing';
  const isSpeaking = voiceState === 'speaking';
  // Processing is the only truly uninterruptible state (awaiting Whisper response).
  const isBlocked = disabled || isProcessing;

  const handlePress = async () => {
    if (isBlocked) return;

    if (!isListening) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await beginListening();
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const transcript = await finishListening();
      if (transcript) {
        onTranscript(transcript);
      } else {
        await announce("I didn't catch that. Tap to try again.", 'interrupt');
      }
    }
  };

  const label = isListening
    ? 'Recording. Tap to stop and process.'
    : isProcessing
    ? 'Processing your speech. Please wait.'
    : isSpeaking
    ? 'Speaking. Tap to interrupt.'
    : 'Tap to speak.';

  return (
    <Pressable
      onPress={handlePress}
      style={[styles.container, isBlocked && styles.containerDisabled]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={screenHint}
    >
      <View style={[styles.orb, isListening && styles.orbActive, isProcessing && styles.orbProcessing]} />
      <Text style={styles.statusText}>
        {isListening
          ? 'Listening...'
          : isProcessing
          ? 'Processing...'
          : isSpeaking
          ? 'Speaking...'
          : 'Tap to speak'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0a1628',
  },
  containerDisabled: {
    opacity: 0.5,
  },
  orb: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#1a3a6b',
    marginBottom: 14,
  },
  orbActive: {
    backgroundColor: '#c53030',
  },
  orbProcessing: {
    backgroundColor: '#744210',
  },
  statusText: {
    color: '#6b8cae',
    fontSize: 17,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
});
