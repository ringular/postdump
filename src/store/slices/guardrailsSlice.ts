// ============================================================
// Guardrails Slice
// No-go topics, auto-approve threshold, banned phrases.
// ============================================================

export interface GuardrailsSlice {
  noGoTopics: string[];
  bannedPhrases: string[];
  autoApproveThreshold: number; // 0-100
  requireApprovalForThreads: boolean;

  addNoGoTopic: (topic: string) => void;
  removeNoGoTopic: (topic: string) => void;
  setNoGoTopics: (topics: string[]) => void;
  addBannedPhrase: (phrase: string) => void;
  removeBannedPhrase: (phrase: string) => void;
  setAutoApproveThreshold: (threshold: number) => void;
  setRequireApproval: (val: boolean) => void;
}

export function createGuardrailsSlice(set: any, _get?: any, _api?: any): GuardrailsSlice {
  return {
    noGoTopics: [],
    bannedPhrases: [],
    autoApproveThreshold: 80,
    requireApprovalForThreads: true,

    addNoGoTopic: (topic) =>
      set((s: any) => ({
        noGoTopics: Array.from(new Set([...s.noGoTopics, topic])),
      })),
    removeNoGoTopic: (topic) =>
      set((s: any) => ({
        noGoTopics: s.noGoTopics.filter((t: string) => t !== topic),
      })),
    setNoGoTopics: (topics: string[]) => set({ noGoTopics: topics }),
    addBannedPhrase: (phrase) =>
      set((s: any) => ({
        bannedPhrases: Array.from(new Set([...s.bannedPhrases, phrase])),
      })),
    removeBannedPhrase: (phrase) =>
      set((s: any) => ({
        bannedPhrases: s.bannedPhrases.filter((p: string) => p !== phrase),
      })),
    setAutoApproveThreshold: (threshold) => set({ autoApproveThreshold: threshold }),
    setRequireApproval: (val) => set({ requireApprovalForThreads: val }),
  };
}
