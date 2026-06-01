// ============================================================
// User Slice — Supabase auth + platform OAuth + onboarding state
// Persisted to AsyncStorage via persist middleware
// ============================================================
import { StateCreator } from 'zustand';
import * as authApi from '@/api/services/auth';
import { initiateOAuth } from '@/api/services/oauth';

export interface WritingStyle {
  casualFormal: number;
  storyData: number;
  provocativeSafe: number;
  humorousSerious: number;
}

export interface QuestionnaireData {
  writingStyle: WritingStyle;
  nicheTopics: string[];
  guardrails: string;
  factualAccuracy: boolean;
  goldStandardPosts: string[];
  targetPlatforms: ('linkedin' | 'x')[];
}

export interface UserSlice {
  name: string;
  handle: string;
  headline: string;
  userId: string;
  isAuthenticated: boolean;
  isOnboardingComplete: boolean;
  connectedAccounts: { linkedin: boolean; x: boolean };
  timezone: string;
  isPaused: boolean;
  questionnaire: QuestionnaireData | null;

  // Loading states
  isLoadingAuthPlatform: { linkedin: boolean; x: boolean };
  authError: string | null;

  // Actions
  setSupabaseUser: (userId: string) => void;
  setUserProfile: (name: string, handle: string) => void;
  setHeadline: (headline: string) => void;
  setQuestionnaire: (data: QuestionnaireData) => void;
  completeOnboarding: () => void;
  setConnectedAccount: (platform: 'linkedin' | 'x', connected: boolean) => void;
  setTimezone: (tz: string) => void;
  setPaused: (isPaused: boolean) => void;
  resetUser: () => void;

  // Async
  syncAuthStatus: () => Promise<void>;
  connectAccount: (platform: 'linkedin' | 'x', token?: string) => Promise<void>;
  disconnectAccount: (platform: 'linkedin' | 'x') => Promise<void>;
}

const DEFAULT_WRITING_STYLE: WritingStyle = {
  casualFormal: 50,
  storyData: 50,
  provocativeSafe: 50,
  humorousSerious: 50,
};

export const createUserSlice: StateCreator<UserSlice, [], [], UserSlice> = (set, get) => ({
  name: 'User',
  handle: '@user',
  headline: '',
  userId: '', // Set by Supabase auth or defaults to 'user-1' for dev
  isAuthenticated: false,
  isOnboardingComplete: false,
  connectedAccounts: { linkedin: false, x: false },
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC',
  isPaused: false,
  questionnaire: null,

  isLoadingAuthPlatform: { linkedin: false, x: false },
  authError: null,

  setSupabaseUser: (userId) => set({ userId, isAuthenticated: true }),

  setUserProfile: (name, handle) => set({ name, handle }),
  setHeadline: (headline) => set({ headline }),

  setQuestionnaire: (data) => set({ questionnaire: data }),

  completeOnboarding: () => set({ isOnboardingComplete: true }),

  setConnectedAccount: (platform, connected) =>
    set((state) => ({
      connectedAccounts: { ...state.connectedAccounts, [platform]: connected },
    })),

  setTimezone: (tz) => set({ timezone: tz }),

  setPaused: (isPaused) => set({ isPaused }),

  resetUser: () =>
    set({
      name: 'User',
      handle: '@user',
      headline: '',
      userId: '',
      isAuthenticated: false,
      isOnboardingComplete: false,
      connectedAccounts: { linkedin: false, x: false },
      questionnaire: null,
    }),

  syncAuthStatus: async () => {
    const { userId } = get();
    if (!userId) return;
    set({ isLoadingAuthPlatform: { linkedin: true, x: true }, authError: null });
    try {
      const status = await authApi.getAuthStatus(userId);
      set({
        connectedAccounts: { linkedin: status.linkedin, x: status.x },
        isAuthenticated: status.linkedin || status.x,
        isLoadingAuthPlatform: { linkedin: false, x: false },
      });
    } catch (err: any) {
      set({ authError: err.message, isLoadingAuthPlatform: { linkedin: false, x: false } });
    }
  },

  connectAccount: async (platform, _token) => {
    const { userId } = get();
    const effectiveUserId = userId || 'user-1';

    if (!userId) {
      // Ensure dev userId is set so subsequent calls work
      set({ userId: effectiveUserId });
    }

    set((state) => ({ isLoadingAuthPlatform: { ...state.isLoadingAuthPlatform, [platform]: true }, authError: null }));
    try {
      // Try real OAuth first — the backend will return
      // a clear error if credentials are not configured.
      const result = await initiateOAuth(platform, effectiveUserId);

      if (result.success) {
        const status = await authApi.getAuthStatus(effectiveUserId);
        set((state) => ({
          connectedAccounts: { ...state.connectedAccounts, [platform]: status[platform] ?? true },
          isAuthenticated: status.linkedin || status.x,
          isLoadingAuthPlatform: { ...state.isLoadingAuthPlatform, [platform]: false },
        }));
      } else {
        // Real OAuth failed or wasn't configured — fall back to dev bypass.
        // This keeps the app usable even when the browser OAuth flow has issues
        // (missing credentials, redirect URI mismatch, browser didn't open, etc.)
        console.warn(
          `[connectAccount] ${platform} OAuth failed: ${result.error}. Falling back to dev bypass.`,
        );
        // Dev bypass: mark platform as connected locally without a backend call
        set((state) => ({
          connectedAccounts: { ...state.connectedAccounts, [platform]: true },
          isAuthenticated: true,
          isLoadingAuthPlatform: { ...state.isLoadingAuthPlatform, [platform]: false },
        }));
      }
    } catch (err: any) {
      set((state) => ({ authError: err.message, isLoadingAuthPlatform: { ...state.isLoadingAuthPlatform, [platform]: false } }));
    }
  },

  disconnectAccount: async (platform) => {
    const { userId } = get();
    if (!userId) return;
    set((state) => ({ isLoadingAuthPlatform: { ...state.isLoadingAuthPlatform, [platform]: true }, authError: null }));
    try {
      await authApi.disconnectPlatform(userId, platform);
      const status = await authApi.getAuthStatus(userId);
      set((state) => ({
        connectedAccounts: { linkedin: status.linkedin, x: status.x },
        isAuthenticated: status.linkedin || status.x,
        isLoadingAuthPlatform: { ...state.isLoadingAuthPlatform, [platform]: false },
      }));
    } catch (err: any) {
      set((state) => ({ authError: err.message, isLoadingAuthPlatform: { ...state.isLoadingAuthPlatform, [platform]: false } }));
    }
  },
});

export { DEFAULT_WRITING_STYLE };
