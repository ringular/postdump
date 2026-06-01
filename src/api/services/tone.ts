// ============================================================
// Tone Profile API Service
// ============================================================
import { get, put, post } from './api';

export interface ToneProfileData {
  formality: 'casual' | 'neutral' | 'formal';
  verbosity: 'concise' | 'balanced' | 'detailed';
  emojiUsage: 'none' | 'minimal' | 'moderate' | 'heavy';
  personaName: string;
  personaDescription: string;
}

export interface ToneProfile {
  id: string;
  platform: 'linkedin' | 'x';
  profileData: ToneProfileData;
  lastUpdated: string;
}

export async function getToneProfiles(userId: string): Promise<ToneProfile[]> {
  const { profiles } = await get<{ profiles: any[] }>('/tone', { userId });
  return profiles.map((p) => ({
    id: p.id,
    platform: p.platform,
    profileData: p.profileData,
    lastUpdated: p.lastUpdated,
  }));
}

export async function saveToneProfile(userId: string, platform: 'linkedin' | 'x', profileData: ToneProfileData): Promise<ToneProfile> {
  const { profile } = await put<{ profile: any }>('/tone', { userId, platform, profileData });
  return {
    id: profile.id,
    platform: profile.platform,
    profileData: profile.profileData,
    lastUpdated: profile.lastUpdated,
  };
}

export async function triggerToneAnalysis(userId: string, platform: 'linkedin' | 'x'): Promise<void> {
  await post('/tone/analyze', { userId, platform });
}
