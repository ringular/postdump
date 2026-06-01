// ============================================================
// Drafts Slice — Real backend CRUD
// ============================================================
import * as draftsApi from '@/api/services/drafts';

export type Platform = 'linkedin' | 'x';
export type DraftStatus = 'new' | 'approved' | 'rejected' | 'refining' | 'scheduled' | 'posted';
export type DraftType = 'post' | 'reply';

export interface SourcePostAuthor {
  name: string;
  handle: string;
  avatarUrl?: string;
}

export interface Draft {
  id: string;
  draftType: DraftType;
  platform: Platform;
  body: string;
  mediaUrl?: string;
  threadCount?: number;
  status: DraftStatus;
  revisionCount: number;
  riskScore: number;
  riskFlags: string[];
  ideaCardId?: string;
  sourceDumpText?: string;
  createdAt: string;
  updatedAt: string;
  feedback?: { reason: string; text?: string };
  wordCount?: number;

  // ── Reply-specific fields ──
  sourcePostId?: string;
  sourcePostContent?: string;
  sourcePostAuthor?: SourcePostAuthor;
}

export interface DraftsSlice {
  drafts: Draft[];
  approvedDraftIds: string[];
  rejectedDraftIds: string[];
  currentDraftIndex: number;
  filterPlatform: 'all' | Platform | 'rejected';
  filterType: 'all' | 'post' | 'reply';
  filterStatus: DraftStatus | 'all';
  draftQuery: string;
  isLoading: boolean;
  error: string | null;
  isRefining: boolean;
  refineError: string | null;

  setFilterPlatform: (filter: 'all' | Platform | 'rejected') => void;
  setFilterType: (filter: 'all' | 'post' | 'reply') => void;
  setFilterStatus: (filter: DraftStatus | 'all') => void;
  setDraftQuery: (query: string) => void;
  setDrafts: (drafts: Draft[]) => void;
  updateDraft: (id: string, updates: Partial<Draft>) => void;
  deleteDraft: (id: string) => void;
  approveDraft: (id: string) => void;
  rejectDraft: (id: string) => void;
  refineDraft: (id: string, instruction: string) => void;
  markRefining: (id: string) => void;
  addDraft: (draft: Draft) => void;
  moveNext: () => void;
  editDraftBody: (id: string, body: string) => void;
  submitFeedback: (id: string, reason: string, text?: string) => void;

  // Async
  fetchDrafts: (userId: string, filters?: { status?: string; platform?: string }) => Promise<void>;
  fetchApprove: (draftId: string, scheduledAt?: string) => Promise<void>;
  fetchReject: (draftId: string, reason?: string, text?: string) => Promise<void>;
  fetchRefine: (draftId: string, instruction: string) => Promise<void>;
  fetchDelete: (draftId: string) => Promise<void>;
}

export function createDraftsSlice(set: any, get: any, _api?: any): DraftsSlice {
  return {
    drafts: [],
    approvedDraftIds: [],
    rejectedDraftIds: [],
    currentDraftIndex: 0,
    filterPlatform: 'all',
    filterType: 'all',
    filterStatus: 'all',
    draftQuery: '',
    isLoading: false,
    error: null,
    isRefining: false,
    refineError: null,

    setFilterPlatform: (filter) => set({ filterPlatform: filter }),
    setFilterType: (filter) => set({ filterType: filter }),
    setFilterStatus: (filter) => set({ filterStatus: filter }),
    setDraftQuery: (query) => set({ draftQuery: query }),
    setDrafts: (drafts) => set({ drafts }),

    updateDraft: (id, updates) =>
      set((s: any) => ({
        drafts: s.drafts.map((d: Draft) =>
          d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d
        ),
      })),

    deleteDraft: (id) =>
      set((s: any) => ({
        drafts: s.drafts.filter((d: Draft) => d.id !== id),
      })),

    approveDraft: (id) =>
      set((s: any) => ({
        drafts: s.drafts.map((d: Draft) =>
          d.id === id ? { ...d, status: 'approved' as DraftStatus, updatedAt: new Date().toISOString() } : d
        ),
        approvedDraftIds: [...s.approvedDraftIds, id],
      })),

    rejectDraft: (id) =>
      set((s: any) => ({
        drafts: s.drafts.filter((d: Draft) => d.id !== id),
        rejectedDraftIds: [...s.rejectedDraftIds, id],
      })),

    addDraft: (draft) =>
      set((s: any) => ({
        // Dedup by ID — no matter where the draft comes from, never let duplicates accumulate
        drafts: s.drafts.some((d: Draft) => d.id === draft.id)
          ? s.drafts
          : [draft, ...s.drafts],
      })),

    markRefining: (id) =>
      set((s: any) => ({
        drafts: s.drafts.map((d: Draft) =>
          d.id === id ? { ...d, status: 'refining' as DraftStatus, updatedAt: new Date().toISOString() } : d
        ),
      })),

    refineDraft: (id, instruction) =>
      set((s: any) => ({
        drafts: s.drafts.map((d: Draft) =>
          d.id === id
            ? {
                ...d,
                status: 'new' as DraftStatus,
                body: `${d.body}\n\n[Refined: ${instruction}]`,
                revisionCount: d.revisionCount + 1,
                updatedAt: new Date().toISOString(),
              }
            : d
        ),
      })),

    moveNext: () =>
      set((s: any) => ({
        currentDraftIndex: Math.min(s.currentDraftIndex + 1, s.drafts.length - 1),
      })),

    editDraftBody: (id, body) =>
      set((s: any) => ({
        drafts: s.drafts.map((d: Draft) =>
          d.id === id ? { ...d, body, updatedAt: new Date().toISOString() } : d
        ),
      })),

    submitFeedback: (id, reason, text) =>
      set((s: any) => ({
        drafts: s.drafts.map((d: Draft) =>
          d.id === id
            ? { ...d, status: 'rejected' as DraftStatus, feedback: { reason, text }, updatedAt: new Date().toISOString() }
            : d
        ),
        rejectedDraftIds: [...s.rejectedDraftIds, id],
      })),

    // ─── Async API calls ───
    fetchDrafts: async (userId: string, filters?) => {
      set({ isLoading: true, error: null });
      try {
        const drafts = await draftsApi.listDrafts(userId, filters);
        // Safety net: deduplicate by ID on ingest (belt AND suspenders)
        const seen = new Set<string>();
        const unique = drafts.filter((d: any) => {
          const id = d.id;
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });
        set({ drafts: unique as Draft[], isLoading: false });
      } catch (err: any) {
        set({ error: err.message, isLoading: false });
      }
    },

    fetchApprove: async (draftId: string, scheduledAt?: string) => {
      try {
        const updated = await draftsApi.approveDraft(draftId, scheduledAt);
        set((s: any) => ({
          drafts: s.drafts.map((d: Draft) =>
            d.id === draftId ? { ...d, status: updated.status as DraftStatus, updatedAt: updated.updatedAt } : d
          ),
          approvedDraftIds: [...(s.approvedDraftIds || []), draftId],
        }));
      } catch (err: any) {
        set({ error: err.message });
      }
    },

    fetchReject: async (draftId: string, reason?: string, text?: string) => {
      try {
        const updated = await draftsApi.rejectDraft(draftId, reason, text);
        set((s: any) => ({
          // Move rejected out of main queue (or mark status)
          drafts: s.drafts.map((d: Draft) =>
            d.id === draftId ? { ...d, status: updated.status as DraftStatus, updatedAt: updated.updatedAt } : d
          ),
          rejectedDraftIds: [...(s.rejectedDraftIds || []), draftId],
        }));
      } catch (err: any) {
        set({ error: err.message });
      }
    },

    fetchRefine: async (draftId: string, instruction: string) => {
      set({ isRefining: true, refineError: null });
      try {
        const updated = await draftsApi.markRefining(draftId, instruction);
        set((s: any) => ({
          drafts: s.drafts.map((d: Draft) =>
            d.id === draftId
              ? { ...d, status: updated.status as DraftStatus, updatedAt: updated.updatedAt }
              : d
          ),
          isRefining: false,
        }));
      } catch (err: any) {
        set({ refineError: err.message, isRefining: false });
      }
    },

    fetchDelete: async (draftId: string) => {
      try {
        await draftsApi.deleteDraft(draftId);
        set((s: any) => ({
          drafts: s.drafts.filter((d: Draft) => d.id !== draftId),
        }));
      } catch (err: any) {
        set({ error: err.message });
      }
    },
  };
}
