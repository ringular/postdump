// ============================================================
// Tone Slice — Syncs tone profile to backend per platform
// ============================================================
import * as toneApi from '@/api/services/tone';

export interface LikedPost {
  id: string;
  content: string;
  platform: 'linkedin' | 'x';
  style: string; // e.g. 'storytelling', 'data-driven', 'humorous', 'direct'
}

export interface ToneSlice {
  formality: 'casual' | 'neutral' | 'formal';
  verbosity: 'concise' | 'balanced' | 'detailed';
  emojiUsage: 'none' | 'minimal' | 'moderate' | 'heavy';
  personaName: string;
  personaDescription: string;
  likedPosts: LikedPost[];

  setFormality: (v: ToneSlice['formality']) => void;
  setVerbosity: (v: ToneSlice['verbosity']) => void;
  setEmojiUsage: (v: ToneSlice['emojiUsage']) => void;
  setPersona: (name: string, description: string) => void;
  likePost: (post: LikedPost) => void;
  unlikePost: (postId: string) => void;
  syncToBackend: (userId: string, platform: 'linkedin' | 'x') => Promise<void>;
  loadFromBackend: (userId: string, platform: 'linkedin' | 'x') => Promise<void>;
}

export function createToneSlice(set: any, get: any, _api?: any): ToneSlice {
  return {
    formality: 'neutral',
    verbosity: 'balanced',
    emojiUsage: 'minimal',
    personaName: '',
    personaDescription: '',
    likedPosts: [],

    setFormality: (v) => set({ formality: v }),
    setVerbosity: (v) => set({ verbosity: v }),
    setEmojiUsage: (v) => set({ emojiUsage: v }),
    setPersona: (name, description) => set({ personaName: name, personaDescription: description }),

    likePost: (post) =>
      set((s: ToneSlice) => ({
        likedPosts: s.likedPosts.some((p) => p.id === post.id)
          ? s.likedPosts
          : [...s.likedPosts, post],
      })),
    unlikePost: (postId) =>
      set((s: ToneSlice) => ({
        likedPosts: s.likedPosts.filter((p) => p.id !== postId),
      })),

    syncToBackend: async (userId: string, platform: 'linkedin' | 'x') => {
      const { formality, verbosity, emojiUsage, personaName, personaDescription } = get() as ToneSlice;
      await toneApi.saveToneProfile(userId, platform, {
        formality,
        verbosity,
        emojiUsage,
        personaName,
        personaDescription,
      });
    },

    loadFromBackend: async (userId: string, platform: 'linkedin' | 'x') => {
      const profiles = await toneApi.getToneProfiles(userId);
      const match = profiles.find((p) => p.platform === platform);
      if (match) {
        const d = match.profileData;
        set({
          formality: d.formality,
          verbosity: d.verbosity,
          emojiUsage: d.emojiUsage,
          personaName: d.personaName,
          personaDescription: d.personaDescription,
        });
      }
    },
  };
}
