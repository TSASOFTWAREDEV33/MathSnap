import React, { createContext, useCallback, useContext, useReducer, useEffect } from 'react';
import type { VoiceState } from '../types';
import { speak, stopAll, getRate, setRate } from '../services/tts';
import { startRecording, stopRecordingAndTranscribe, cancelRecording } from '../services/stt';

interface State {
  voiceState: VoiceState;
  ttsRate: number;
}

type Action =
  | { type: 'SET_VOICE'; voiceState: VoiceState }
  | { type: 'SET_RATE'; rate: number };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_VOICE':
      return { ...state, voiceState: action.voiceState };
    case 'SET_RATE':
      return { ...state, ttsRate: action.rate };
    default:
      return state;
  }
}

interface ContextValue {
  voiceState: VoiceState;
  ttsRate: number;
  announce: (text: string, priority?: 'interrupt' | 'queue') => Promise<void>;
  beginListening: () => Promise<void>;
  finishListening: () => Promise<string>;
  abortListening: () => void;
  changeTTSRate: (rate: number) => Promise<void>;
}

const VoiceAgentContext = createContext<ContextValue | null>(null);

export function VoiceAgentProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { voiceState: 'idle', ttsRate: 0.55 });

  useEffect(() => {
    getRate().then((rate) => dispatch({ type: 'SET_RATE', rate }));
  }, []);

  const announce = useCallback(async (text: string, priority: 'interrupt' | 'queue' = 'queue') => {
    dispatch({ type: 'SET_VOICE', voiceState: 'speaking' });
    await speak(text, priority);
    dispatch({ type: 'SET_VOICE', voiceState: 'idle' });
  }, []);

  const beginListening = useCallback(async () => {
    stopAll();
    dispatch({ type: 'SET_VOICE', voiceState: 'listening' });
    await startRecording();
  }, []);

  const finishListening = useCallback(async (): Promise<string> => {
    dispatch({ type: 'SET_VOICE', voiceState: 'processing' });
    try {
      const transcript = await stopRecordingAndTranscribe();
      dispatch({ type: 'SET_VOICE', voiceState: 'idle' });
      return transcript;
    } catch {
      dispatch({ type: 'SET_VOICE', voiceState: 'idle' });
      return '';
    }
  }, []);

  const abortListening = useCallback(() => {
    cancelRecording();
    dispatch({ type: 'SET_VOICE', voiceState: 'idle' });
  }, []);

  const changeTTSRate = useCallback(async (rate: number) => {
    await setRate(rate);
    dispatch({ type: 'SET_RATE', rate });
  }, []);

  return (
    <VoiceAgentContext.Provider
      value={{
        voiceState: state.voiceState,
        ttsRate: state.ttsRate,
        announce,
        beginListening,
        finishListening,
        abortListening,
        changeTTSRate,
      }}
    >
      {children}
    </VoiceAgentContext.Provider>
  );
}

export function useVoiceAgent(): ContextValue {
  const ctx = useContext(VoiceAgentContext);
  if (!ctx) throw new Error('useVoiceAgent must be used within VoiceAgentProvider');
  return ctx;
}
