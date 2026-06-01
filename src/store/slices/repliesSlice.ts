// ============================================================
// Replies Slice — fetches reply drafts and merges into unified drafts array
// ============================================================
import * as repliesApi from '@/api/services/replies';
import type { Draft } from '@/store/slices/draftsSlice';

export interface RepliesSlice {
  // Async fetch — merges reply drafts into the main drafts array
  fetchReplies: (userId: string, status?: string) => Promise<void>;
  approveReply: (replyId: string) => Promise<void>;
  rejectReply: (replyId: string, reason?: string, text?: string) => Promise<void>;
  refineReply: (replyId: string, instruction?: string) => Promise<void>;
}

export function createRepliesSlice(set: any, get: any, _api?: any): RepliesSlice {
  return {
    fetchReplies: async (userId: string, status?: string) => {
      try {
        const replyDrafts = await repliesApi.listReplies(userId, status);

        // Merge reply drafts into the unified drafts array, deduplicating by id
        set((s: any) => {
          const existingIds = new Set(s.drafts.map((d: Draft) => d.id));
          const newReplies = replyDrafts.filter((r: Draft) => !existingIds.has(r.id));
          return {
            drafts: [...newReplies, ...s.drafts],
            isLoading: false,
          };
        });
      } catch (err: any) {
        set({ error: err.message, isLoading: false });
      }
    },

    approveReply: async (replyId: string) => {
      try {
        const updated = await repliesApi.approveReply(replyId);
        set((s: any) => ({
          drafts: s.drafts.map((d: Draft) =>
            d.id === replyId ? { ...d, status: updated.status, updatedAt: updated.updatedAt } : d
          ),
          approvedDraftIds: [...(s.approvedDraftIds || []), replyId],
        }));
      } catch (err: any) {
        set({ error: err.message });
      }
    },

    rejectReply: async (replyId: string, reason?: string, text?: string) => {
      try {
        const updated = await repliesApi.rejectReply(replyId, reason, text);
        set((s: any) => ({
          drafts: s.drafts.map((d: Draft) =>
            d.id === replyId
              ? { ...d, status: 'rejected' as const, feedback: { reason: reason || 'rejected', text }, updatedAt: updated.updatedAt }
              : d
          ),
          rejectedDraftIds: [...(s.rejectedDraftIds || []), replyId],
        }));
      } catch (err: any) {
        set({ error: err.message });
      }
    },

    refineReply: async (replyId: string, instruction?: string) => {
      set({ isRefining: true, refineError: null });
      try {
        const updated = await repliesApi.refineReply(replyId, instruction);
        set((s: any) => ({
          drafts: s.drafts.map((d: Draft) =>
            d.id === replyId
              ? { ...d, body: updated.body, status: 'new' as const, revisionCount: (d.revisionCount || 0) + 1, updatedAt: updated.updatedAt }
              : d
          ),
          isRefining: false,
        }));
      } catch (err: any) {
        set({ refineError: err.message, isRefining: false });
      }
    },
  };
}
