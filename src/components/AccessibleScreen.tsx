import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useVoiceAgent } from '../voice/VoiceAgentContext';

interface Props {
  announcement: string;
  children: React.ReactNode;
}

// Wraps every screen. Announces itself via TTS on mount so blind users always know where they are.
export function AccessibleScreen({ announcement, children }: Props) {
  const { announce } = useVoiceAgent();

  useEffect(() => {
    const timer = setTimeout(() => {
      announce(announcement, 'interrupt');
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.container} accessible={false}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a1628',
  },
});
