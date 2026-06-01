import { useState, useCallback, useRef, useEffect } from 'react';
import { Audio } from 'expo-av';
import { useAppStore } from '@/store';

export interface VoiceRecorderState {
  isRecording: boolean;
  durationMs: number;
  uri: string | null;
  error: string | null;
  start: () => Promise<void>;
  stop: () => Promise<string | null>;
}

/**
 * Hook that wraps expo-av Audio recording.
 * Keeps store.isRecording in sync for UI timer + waveform.
 */
export function useVoiceRecorder(): VoiceRecorderState {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [durationMs, setDurationMs] = useState(0);
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const storeStart = useAppStore((s) => s.startRecording);
  const storeStop = useAppStore((s) => s.stopRecording);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Timer increments while recording
  useEffect(() => {
    if (recording) {
      intervalRef.current = setInterval(() => {
        setDurationMs((p) => p + 1000);
      }, 1000);
    } else {
      clearTimer();
      setDurationMs(0);
    }
    return () => clearTimer();
  }, [recording, clearTimer]);

  const start = useCallback(async () => {
    setError(null);
    setUri(null);
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        setError('Microphone permission denied');
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(rec);
      storeStart();
    } catch (e: any) {
      setError(e.message || 'Failed to start recording');
    }
  }, [storeStart]);

  const stop = useCallback(async (): Promise<string | null> => {
    if (!recording) return null;
    try {
      await recording.stopAndUnloadAsync();
      const fileUri = recording.getURI();
      setRecording(null);
      storeStop();
      if (fileUri) setUri(fileUri);
      return fileUri;
    } catch (e: any) {
      setError(e.message || 'Failed to stop recording');
      setRecording(null);
      storeStop();
      return null;
    }
  }, [recording, storeStop]);

  return {
    isRecording: !!recording,
    durationMs,
    uri,
    error,
    start,
    stop,
  };
}
