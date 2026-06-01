// ============================================================
// Voice API Service — Multipart audio upload to backend
// ============================================================
import { config } from '@/config/env';

const API_BASE = config.apiUrl;

export interface VoiceUploadResult {
  success: boolean;
  ideaId: string;
  transcript: string;
  message: string;
}

/**
 * Upload an audio recording for transcription.
 * @param audioUri The local file URI from expo-av recording
 * @param userId  The current user ID
 */
export async function uploadVoice(audioUri: string, userId: string): Promise<VoiceUploadResult> {
  const formData = new FormData();
  // React Native FormData needs a plain object for files
  const fileBody = {
    uri: audioUri,
    name: 'recording.m4a',
    type: 'audio/m4a',
  } as unknown as Blob;

  formData.append('audio', fileBody);
  formData.append('userId', userId);

  const res = await fetch(`${API_BASE}/ideas/voice`, {
    method: 'POST',
    body: formData,
    headers: {
      Accept: 'application/json',
    },
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Voice upload failed');
  return json;
}
