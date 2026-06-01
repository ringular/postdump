import { useCallback } from 'react';
import { useAppStore } from '@/store';

/**
 * Fire-and-forget dump submission hook.
 *
 * Every submit* method:
 *  1. Creates the dump in the store (instant — UI shows it immediately)
 *  2. Kicks off AI generation in the background (no await)
 *  3. Returns the dump id so callers can track it if needed
 *
 * The store's generateDrafts already handles success/error state on the
 * dump object, so the Drafts tab picks up new drafts via polling.
 */

function buildPayload(store: ReturnType<typeof useAppStore.getState>) {
  return {
    toneProfile: {
      formality: store.formality,
      verbosity: store.verbosity,
      emojiUsage: store.emojiUsage,
      personaName: store.personaName,
      personaDescription: store.personaDescription,
    },
    guardrails: {
      noGoTopics: store.noGoTopics,
      bannedPhrases: store.bannedPhrases,
      factualAccuracy: store.questionnaire?.factualAccuracy ?? false,
    },
    platforms: store.questionnaire?.targetPlatforms || (['linkedin', 'x'] as const),
    nicheTags: store.questionnaire?.nicheTopics || [],
    likedPosts: store.likedPosts || [],
  };
}

export function useGenerateDrafts() {
  const submitText = useCallback((rawInput: string, platforms?: ('linkedin' | 'x')[]): string => {
    const store = useAppStore.getState();
    const dump = store.submitText(rawInput);
    const { toneProfile, guardrails, platforms: defaultPlatforms, nicheTags, likedPosts } = buildPayload(store);

    // Use per-dump selection if provided, fall back to questionnaire defaults
    const resolvedPlatforms = platforms && platforms.length > 0 ? platforms : defaultPlatforms;

    // Fire and forget — generation runs in background
    store
      .generateDrafts(store.userId, dump.id, toneProfile, guardrails, resolvedPlatforms, nicheTags, likedPosts)
      .catch((err: any) => console.error('[useGenerateDrafts] bg error', err));

    return dump.id;
  }, []);

  const submitLink = useCallback((url: string, reaction?: string, platforms?: ('linkedin' | 'x')[]): string => {
    const store = useAppStore.getState();
    const dump = store.submitLink(url, reaction);
    const { toneProfile, guardrails, platforms: defaultPlatforms, nicheTags, likedPosts } = buildPayload(store);

    const resolvedPlatforms = platforms && platforms.length > 0 ? platforms : defaultPlatforms;

    store
      .generateDrafts(store.userId, dump.id, toneProfile, guardrails, resolvedPlatforms, nicheTags, likedPosts)
      .catch((err: any) => console.error('[useGenerateDrafts] bg error', err));

    return dump.id;
  }, []);

  const submitPhoto = useCallback((caption: string, platforms?: ('linkedin' | 'x')[]): string => {
    const store = useAppStore.getState();
    const dump = store.submitPhoto(caption);
    const { toneProfile, guardrails, platforms: defaultPlatforms, nicheTags, likedPosts } = buildPayload(store);

    const resolvedPlatforms = platforms && platforms.length > 0 ? platforms : defaultPlatforms;

    store
      .generateDrafts(store.userId, dump.id, toneProfile, guardrails, resolvedPlatforms, nicheTags, likedPosts)
      .catch((err: any) => console.error('[useGenerateDrafts] bg error', err));

    return dump.id;
  }, []);

  const submitVoiceTranscript = useCallback((transcript: string, platforms?: ('linkedin' | 'x')[]): string => {
    const store = useAppStore.getState();
    // Re-use text submission path — the rawInput IS the transcript
    const dump = store.submitText(transcript);
    // Override the type to 'voice' on the dump
    useAppStore.setState((s: any) => ({
      pendingDumps: s.pendingDumps.map((d: any) =>
        d.id === dump.id ? { ...d, type: 'voice' } : d
      ),
    }));
    const { toneProfile, guardrails, platforms: defaultPlatforms, nicheTags, likedPosts } = buildPayload(store);

    const resolvedPlatforms = platforms && platforms.length > 0 ? platforms : defaultPlatforms;

    store
      .generateDrafts(store.userId, dump.id, toneProfile, guardrails, resolvedPlatforms, nicheTags, likedPosts)
      .catch((err: any) => console.error('[useGenerateDrafts] bg error', err));

    return dump.id;
  }, []);

  return { submitText, submitLink, submitPhoto, submitVoiceTranscript };
}
