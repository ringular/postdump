// ============================================================
// On-device speech-to-text hook using OS-native recognition
// (iOS SFSpeechRecognizer / Android SpeechRecognizer)
//
// Native module NOT available in Expo Go — degrades gracefully.
// Works only in dev-client / production builds.
// ============================================================
import { useState, useCallback } from 'react';

// Lazy-load native module — won't crash in Expo Go
let ExpoSpeechRecognitionModule: any = null;
let useSpeechRecognitionEvent: any;
try {
  const mod = require('expo-speech-recognition');
  ExpoSpeechRecognitionModule = mod.ExpoSpeechRecognitionModule;
  useSpeechRecognitionEvent = mod.useSpeechRecognitionEvent;
} catch {
  // Native module unavailable — hook will report error on use
  ExpoSpeechRecognitionModule = null;
  useSpeechRecognitionEvent = null;
}

export interface LocalSttState {
  transcript: string;
  isListening: boolean;
  error: string | null;
  start: () => Promise<void>;
  stop: () => Promise<string>;
}

export function useLocalSpeechToText(): LocalSttState {
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Event listeners ──
  // Safe wrapper — no-op when native module isn't available (Expo Go)
  const safeUseEvent = useSpeechRecognitionEvent || (() => {});

  safeUseEvent('result', (event: any) => {
    // event.results is an array of recognition alternatives
    // The first item is the best match
    const best = event.results?.[0]?.transcript;
    if (best) setTranscript(best);
  });

  safeUseEvent('error', (event: any) => {
    setError(event.message || 'Speech recognition failed');
    setIsListening(false);
  });

  safeUseEvent('end', () => {
    setIsListening(false);
  });

  // ── Start listening ──
  const start = useCallback(async () => {
    setError(null);
    setTranscript('');

    try {
      if (!ExpoSpeechRecognitionModule) {
        setError('On-device STT unavailable in Expo Go — use native build or dev client');
        return;
      }
      // Request permission implicitly (handled by the module)
      await ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
        interimResults: true,
        continuous: false,
      });
      setIsListening(true);
    } catch (e: any) {
      setError(e.message || 'Failed to start speech recognition');
    }
  }, []);

  // ── Stop and return transcript ──
  const stop = useCallback(async (): Promise<string> => {
    if (ExpoSpeechRecognitionModule) {
      try {
        await ExpoSpeechRecognitionModule.stop();
      } catch (_) {
        // Android may throw if already stopped — ignore
      }
    }
    setIsListening(false);
    // Return whatever we captured so far
    return transcript;
  }, [transcript]);

  return { transcript, isListening, start, stop, error };
}
