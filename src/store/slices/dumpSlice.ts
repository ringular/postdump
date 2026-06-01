// ============================================================
// Dump Slice — Wires to backend AI generation
// ============================================================
import { ideasApi } from '@/api/services/ideas';
import type { ScrapedPreview } from '@/api/services/ideas';
import { saveLocalIdea, markLocalSynced, markLocalFailed, getPendingIdeas } from '@/lib/localIdeas';

export type DumpMode = 'voice' | 'text' | 'link' | 'photo';
export type ProcessingStatus = 'idle' | 'transcribing' | 'generating' | 'ready' | 'error';
export type SttMode = 'local' | 'cloud';

export interface Dump {
  id: string;
  type: DumpMode;
  rawInput: string;
  url?: string;
  reaction?: string;
  status: ProcessingStatus;
  draftsGenerated: number;
  createdAt: string;
  imageUri?: string;      // Local URI picked from camera/library
  imageUrl?: string;       // Backend URL after upload
  errorMessage?: string;
}

export interface DumpSlice {
  // State
  dumpMode: DumpMode;
  sttMode: SttMode;
  linkPreview: ScrapedPreview | null;
  scrapingUrl: boolean;
  isRecording: boolean;
  recordingDuration: number;
  isPaused: boolean;
  currentDump: Dump | null;
  pendingDumps: Dump[];
  processingStatus: ProcessingStatus;
  photoUri: string | null;

  // Actions
  setDumpMode: (mode: DumpMode) => void;
  setSttMode: (mode: SttMode) => void;
  scrapePreview: (url: string) => Promise<void>;
  clearLinkPreview: () => void;
  startRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => void;
  setProcessingStatus: (status: ProcessingStatus) => void;
  completeProcessing: (dumpId: string, draftsCount: number) => void;
  resetCurrentDump: () => void;

  submitText: (text: string) => Dump;
  submitLink: (url: string, reaction?: string) => Dump;
  submitPhoto: (caption: string) => Dump;
  setPhotoUri: (imageUri: string) => void;
  markDumpError: (dumpId: string, msg: string) => void;
  dismissDump: () => void;

  // Async: send to backend
  generateDrafts: (
    userId: string,
    dumpId: string,
    toneProfile: any,
    guardrails: any,
    platforms: ('linkedin' | 'x')[],
    nicheTags: string[],
    likedPosts?: { id: string; content: string; platform: 'linkedin' | 'x'; style: string }[]
  ) => Promise<void>;

  // Local-first: sync any pending local ideas to backend
  syncPendingIdeas: (userId: string) => Promise<number>;
}

function makeId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function createDumpSlice(set: any, get: any, _api?: any): DumpSlice {
  return {
    dumpMode: 'voice',
    sttMode: 'local',
    linkPreview: null,
    scrapingUrl: false,
    isRecording: false,
    isPaused: false,
    recordingDuration: 0,
    currentDump: null,
    pendingDumps: [],
    processingStatus: 'idle',
    photoUri: null,

    setDumpMode: (mode) => set({ dumpMode: mode, processingStatus: 'idle' }),

    setSttMode: (mode) => set({ sttMode: mode }),

    scrapePreview: async (url) => {
      set({ scrapingUrl: true, linkPreview: null });
      try {
        const preview = await ideasApi.scrapeUrl(url);
        set({ linkPreview: preview, scrapingUrl: false });
      } catch (e: any) {
        console.warn('[scrapePreview]', e.message);
        set({ scrapingUrl: false, linkPreview: null });
      }
    },

    clearLinkPreview: () => set({ linkPreview: null, scrapingUrl: false }),

    startRecording: () => set({ isRecording: true, isPaused: false, recordingDuration: 0 }),
    pauseRecording: () => set({ isPaused: true }),
    resumeRecording: () => set({ isPaused: false }),
    stopRecording: () => set({ isRecording: false, isPaused: false }),

    setProcessingStatus: (status) => set({ processingStatus: status }),

    submitText: (text) => {
      const dump: Dump = {
        id: makeId(),
        type: 'text',
        rawInput: text,
        status: 'generating',
        draftsGenerated: 0,
        createdAt: new Date().toISOString(),
      };
      set((s: any) => ({ pendingDumps: [dump, ...s.pendingDumps], currentDump: dump, processingStatus: 'generating' }));
      return dump;
    },

    submitLink: (url, reaction) => {
      const dump: Dump = {
        id: makeId(),
        type: 'link',
        rawInput: reaction || '',
        url,
        reaction,
        status: 'generating',
        draftsGenerated: 0,
        createdAt: new Date().toISOString(),
      };
      set((s: any) => ({ pendingDumps: [dump, ...s.pendingDumps], currentDump: dump, processingStatus: 'generating' }));
      return dump;
    },

    submitPhoto: (caption) => {
      const dump: Dump = {
        id: makeId(),
        type: 'photo',
        rawInput: caption,
        status: 'generating',
        draftsGenerated: 0,
        createdAt: new Date().toISOString(),
        imageUri: get().photoUri, // from setPhotoUri
      };
      set((s: any) => ({ pendingDumps: [dump, ...s.pendingDumps], currentDump: dump, processingStatus: 'generating' }));
      return dump;
    },

    setPhotoUri: (imageUri) => set({ photoUri: imageUri }),

    completeProcessing: (dumpId, draftsCount) =>
      set((s: any) => ({
        pendingDumps: s.pendingDumps.map((d: Dump) =>
          d.id === dumpId ? { ...d, status: 'ready' as ProcessingStatus, draftsGenerated: draftsCount } : d
        ),
        currentDump: s.currentDump?.id === dumpId
          ? { ...s.currentDump, status: 'ready', draftsGenerated: draftsCount }
          : s.currentDump,
        processingStatus: 'ready',
      })),

    markDumpError: (dumpId, msg) =>
      set((s: any) => ({
        pendingDumps: s.pendingDumps.map((d: Dump) =>
          d.id === dumpId ? { ...d, status: 'error' as ProcessingStatus, errorMessage: msg } : d
        ),
        currentDump: s.currentDump?.id === dumpId
          ? { ...s.currentDump, status: 'error', errorMessage: msg }
          : s.currentDump,
        processingStatus: 'error',
      })),

    resetCurrentDump: () =>
      set({ currentDump: null, processingStatus: 'idle', dumpMode: 'voice' }),

    dismissDump: () =>
      set({ currentDump: null, processingStatus: 'idle' }),

    // ─── ACTUAL BACKEND CALL ───
    // 1. Saves locally first (local-first — survives network gaps)
    // 2. Backend persist + generation
    // 3. Marks synced or failed
    generateDrafts: async (userId, dumpId, toneProfile, guardrails, platforms, nicheTags, likedPosts = []) => {
      const { currentDump } = get() as { currentDump: Dump | null };
      if (!currentDump) return;

      // ── Local-first: save immediately ──
      let localId: string | undefined;
      try {
        localId = await saveLocalIdea({
          inputType: currentDump.type,
          rawContent: currentDump.rawInput,
          url: currentDump.url,
          imageUri: currentDump.imageUri,
        });
      } catch (e: any) {
        console.warn('[dumpSlice] local save failed:', e.message);
        // Non-fatal — continue to backend attempt
      }

      try {
        // Step 0 — upload photo if present
        let imageUrl: string | undefined;
        if (currentDump.type === 'photo' && currentDump.imageUri) {
          const uploadRes = await ideasApi.uploadPhoto({
            uri: currentDump.imageUri,
            name: `photo-${Date.now()}.jpg`,
            type: 'image/jpeg',
          });
          imageUrl = uploadRes.imageUrl;
          // Persist the imageUrl on the dump so UI can show it
          set((s: any) => ({
            pendingDumps: s.pendingDumps.map((d: Dump) =>
              d.id === dumpId ? { ...d, imageUrl } : d
            ),
            currentDump: s.currentDump?.id === dumpId
              ? { ...s.currentDump, imageUrl }
              : s.currentDump,
          }));
        }

        // Step 1 — persist idea
        const created = await ideasApi.createIdea({
          userId,
          inputType: currentDump.type,
          rawContent: currentDump.rawInput,
          ...(currentDump.url ? { linkMetadata: { url: currentDump.url } } : {}),
          ...(imageUrl ? { imageUrl } : {}),
        });

        if (!created.success) {
          throw new Error('Failed to store idea');
        }

        // Step 2 — generate platform drafts
        const res = await ideasApi.generateDrafts(created.ideaId, {
          userId,
          platforms,
          toneProfile,
          nicheTags: nicheTags || [],
          guardrails: guardrails || { noGoTopics: [], bannedPhrases: [], factualAccuracy: true },
          likedPosts,
        });

        if (res.success) {
          // Mark local entry as synced
          if (localId && created.ideaId) {
            markLocalSynced(localId, created.ideaId).catch(() => {});
          }

          set((s: any) => ({
            pendingDumps: s.pendingDumps.map((d: Dump) =>
              d.id === dumpId ? { ...d, status: 'ready' as ProcessingStatus, draftsGenerated: res.drafts.length } : d
            ),
            currentDump: s.currentDump?.id === dumpId
              ? { ...s.currentDump, status: 'ready', draftsGenerated: res.drafts.length }
              : s.currentDump,
            processingStatus: 'ready',
          }));

          // Refresh drafts list so the Drafts tab picks up new content
          const store = get() as any;
          if (store.fetchDrafts) {
            store.fetchDrafts(userId).catch(() => {});
          }
        } else {
          throw new Error('Generation failed');
        }
      } catch (err: any) {
        // Mark local entry as failed
        if (localId) {
          markLocalFailed(localId, err.message).catch(() => {});
        }

        set((s: any) => ({
          pendingDumps: s.pendingDumps.map((d: Dump) =>
            d.id === dumpId ? { ...d, status: 'error' as ProcessingStatus, errorMessage: err.message } : d
          ),
          currentDump: s.currentDump?.id === dumpId
            ? { ...s.currentDump, status: 'error', errorMessage: err.message }
            : s.currentDump,
          processingStatus: 'error',
        }));
      }
    },

    // ─── Sync pending local ideas to backend ───
    syncPendingIdeas: async (userId: string) => {
      try {
        const pending = await getPendingIdeas();
        if (pending.length === 0) return 0;

        let synced = 0;
        for (const idea of pending) {
          try {
            // Skip ones that already have an ideaId (partial syncs)
            if (idea.ideaId) {
              await markLocalSynced(idea.localId, idea.ideaId);
              synced++;
              continue;
            }

            const created = await ideasApi.createIdea({
              userId,
              inputType: idea.inputType,
              rawContent: idea.rawContent,
              ...(idea.url ? { linkMetadata: { url: idea.url } } : {}),
              ...(idea.imageUrl ? { imageUrl: idea.imageUrl } : {}),
            });

            if (created.success) {
              await markLocalSynced(idea.localId, created.ideaId);
              synced++;
            }
          } catch (err: any) {
            console.warn(`[dumpSlice] syncPending failed for ${idea.localId}:`, err.message);
          }
        }
        return synced;
      } catch (e: any) {
        console.warn('[dumpSlice] syncPendingIdeas error:', e.message);
        return 0;
      }
    },
  };
}
