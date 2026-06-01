import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import storageAdapter from '@/utils/storageAdapter';

// Import slices
import { createUserSlice, type UserSlice } from './slices/userSlice';
import { createDumpSlice, type DumpSlice } from './slices/dumpSlice';
import { createDraftsSlice, type DraftsSlice } from './slices/draftsSlice';
import { createSchedulesSlice, type SchedulesSlice } from './slices/schedulesSlice';
import { createToneSlice, type ToneSlice } from './slices/toneSlice';
import { createGuardrailsSlice, type GuardrailsSlice } from './slices/guardrailsSlice';
import { createRepliesSlice, type RepliesSlice } from './slices/repliesSlice';

// ─────────────────────────────────────────────────────────────────
// Combined store type
// ─────────────────────────────────────────────────────────────────
export type AppStore = UserSlice & DumpSlice & DraftsSlice & SchedulesSlice & ToneSlice & GuardrailsSlice & RepliesSlice;

// ─────────────────────────────────────────────────────────────────
// Selector helpers (avoid inline selectors in render)
// ─────────────────────────────────────────────────────────────────
export const selectOnboardingComplete = (s: AppStore) => s.isOnboardingComplete;
export const selectConnectedAccounts = (s: AppStore) => s.connectedAccounts;

export const useAppStore = create<AppStore>()(
  persist(
    (...a) => ({
      ...createUserSlice(...a),
      ...createDumpSlice(...a),
      ...createDraftsSlice(...a),
      ...createSchedulesSlice(...a),

      ...createToneSlice(...a),
      ...createGuardrailsSlice(...a),
      ...createRepliesSlice(...a),
    }),
    {
      name: 'postdump-storage',
      storage: createJSONStorage(() => storageAdapter),
      partialize: (state) => ({
        // User
        isAuthenticated: state.isAuthenticated,
        isOnboardingComplete: state.isOnboardingComplete,
        name: state.name,
        handle: state.handle,
        headline: state.headline,
        connectedAccounts: state.connectedAccounts,
        timezone: state.timezone,
        isPaused: state.isPaused,
        // Schedule (new shape)
        schedules: state.schedules,
        // Drafts
        approvedDraftIds: state.approvedDraftIds,
        rejectedDraftIds: state.rejectedDraftIds,
        // Tone
        formality: state.formality,
        verbosity: state.verbosity,
        emojiUsage: state.emojiUsage,
        personaName: state.personaName,
        personaDescription: state.personaDescription,
        likedPosts: state.likedPosts,
        // Guardrails
        noGoTopics: state.noGoTopics,
        bannedPhrases: state.bannedPhrases,
        autoApproveThreshold: state.autoApproveThreshold,
        requireApprovalForThreads: state.requireApprovalForThreads,
      }),
    },
  ),
);
