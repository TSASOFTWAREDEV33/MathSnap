import { useEffect } from 'react';
import { Pressable, StyleSheet, View, Text } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useVoiceAgent } from '../src/voice/VoiceAgentContext';

const FIRST_VISIT =
  'Welcome to MathVoice. I help you read and solve math problems using your voice. Tap anywhere to get started.';

const RETURNING =
  'Welcome back to MathVoice. Tap anywhere to begin, or say new problem to start.';

export default function LaunchScreen() {
  const { announce } = useVoiceAgent();

  useEffect(() => {
    (async () => {
      const onboarded = await AsyncStorage.getItem('mv_onboarded');
      await announce(onboarded ? RETURNING : FIRST_VISIT, 'interrupt');
      if (!onboarded) await AsyncStorage.setItem('mv_onboarded', 'true');
    })();
  }, []);

  return (
    <Pressable
      style={styles.container}
      onPress={() => router.push('/home')}
      accessibilityRole="button"
      accessibilityLabel="MathVoice. Tap to enter the app."
    >
      <View style={styles.center}>
        <Text style={styles.title}>MathVoice</Text>
        <Text style={styles.tagline}>Math for every learner</Text>
      </View>
      <Text style={styles.tapHint}>Tap anywhere to begin</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a1628',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { alignItems: 'center' },
  title: {
    fontSize: 52,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 18,
    color: '#4a6080',
    marginTop: 10,
  },
  tapHint: {
    position: 'absolute',
    bottom: 60,
    fontSize: 15,
    color: '#2a4060',
  },
});
