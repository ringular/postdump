// ============================================================
// Schedules Slice — Synced to backend
// ============================================================
import * as scheduleApi from '@/api/services/schedule';
import * as draftsApi from '@/api/services/drafts';

export type PostInterval = 'daily' | 'weekly' | 'monthly';

export interface ScheduleConfig {
  interval: PostInterval;
  frequency: number;
  timezone: string;
}

export interface ScheduleSlot {
  id: string;
  draftId: string;
  platform: 'linkedin' | 'x';
  scheduledAt: string;
  status: string;
  draft?: {
    id: string;
    content: string;
    platform: string;
  };
}

export interface SchedulesSlice {
  schedules: Record<'linkedin' | 'x', ScheduleConfig>;
  upcomingSlots: ScheduleSlot[];
  isLoading: boolean;
  error: string | null;

  updateSchedule: (platform: 'linkedin' | 'x', config: ScheduleConfig) => void;
  setInterval: (platform: 'linkedin' | 'x', interval: PostInterval) => void;
  setFrequency: (platform: 'linkedin' | 'x', frequency: number) => void;

  syncConfig: (userId: string) => Promise<void>;
  saveConfig: (userId: string, platform: 'linkedin' | 'x') => Promise<void>;
  fetchSlots: (userId: string) => Promise<void>;
  scheduleDraft: (userId: string, draftId: string, platform: 'linkedin' | 'x', scheduledAt: string) => Promise<void>;
  rebalanceSchedule: (userId: string, platform: 'linkedin' | 'x') => Promise<void>;
  cancelSlot: (slotId: string) => Promise<void>;
  rescheduleSlot: (slotId: string, scheduledAt: string) => Promise<void>;
  unapproveDraftFromSlot: (userId: string, draftId: string) => Promise<void>;
}

function defaultSchedule(): ScheduleConfig {
  return {
    interval: 'daily',
    frequency: 2,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  };
}

export function createSchedulesSlice(set: any, get: any, _api?: any): SchedulesSlice {
  return {
    schedules: {
      linkedin: defaultSchedule(),
      x: defaultSchedule(),
    },
    upcomingSlots: [],
    isLoading: false,
    error: null,

    updateSchedule: (platform, config) =>
      set((s: any) => ({
        schedules: { ...s.schedules, [platform]: config },
      })),

    setInterval: (platform, interval) =>
      set((s: any) => ({
        schedules: {
          ...s.schedules,
          [platform]: { ...s.schedules[platform], interval },
        },
      })),

    setFrequency: (platform, frequency) =>
      set((s: any) => ({
        schedules: {
          ...s.schedules,
          [platform]: {
            ...s.schedules[platform],
            frequency: Math.max(1, Math.min(20, Number(frequency) || 1)),
          },
        },
      })),

    syncConfig: async (userId: string) => {
      set({ isLoading: true, error: null });
      try {
        const { timezone, frequencyCaps } = await scheduleApi.getScheduleConfig(userId);
        const caps = frequencyCaps || {};
        const current = (get() as SchedulesSlice).schedules;
        set({
          schedules: {
            linkedin: {
              interval: (caps.linkedin?.interval || 'daily') as PostInterval,
              frequency: caps.linkedin?.frequency || 2,
              timezone: timezone || current.linkedin.timezone,
            },
            x: {
              interval: (caps.x?.interval || 'daily') as PostInterval,
              frequency: caps.x?.frequency || 2,
              timezone: timezone || current.x.timezone,
            },
          },
          isLoading: false,
        });
      } catch (err: any) {
        set({ error: err.message, isLoading: false });
      }
    },

    saveConfig: async (userId: string, platform: 'linkedin' | 'x') => {
      const { schedules } = get() as SchedulesSlice;
      const cfg = schedules[platform];
      try {
        await scheduleApi.updateScheduleConfig(userId, {
          timezone: cfg.timezone,
          frequencyCaps: {
            [platform]: { interval: cfg.interval, frequency: cfg.frequency },
          },
        });
      } catch (err: any) {
        set({ error: err.message });
      }
    },

    fetchSlots: async (userId: string) => {
      set({ isLoading: true, error: null });
      try {
        const slots = await scheduleApi.listScheduleSlots(userId);
        set({ upcomingSlots: slots, isLoading: false });
      } catch (err: any) {
        set({ error: err.message, isLoading: false });
      }
    },

    scheduleDraft: async (userId: string, draftId: string, platform: 'linkedin' | 'x', scheduledAt: string) => {
      set({ isLoading: true, error: null });
      try {
        await scheduleApi.scheduleDraft(userId, draftId, platform, scheduledAt);
        const slots = await scheduleApi.listScheduleSlots(userId);
        set({ upcomingSlots: slots, isLoading: false });
      } catch (err: any) {
        set({ error: err.message, isLoading: false });
      }
    },

    rebalanceSchedule: async (userId: string, platform: 'linkedin' | 'x') => {
      set({ isLoading: true, error: null });
      try {
        const slots = await scheduleApi.rebalanceSchedule(userId, platform);
        // Use function updater to read latest state at set-time,
        // preventing race conditions when both platforms rebalance concurrently.
        // The backend returns the authoritative set of slots for this platform.
        // We replace ALL slots for this platform (not just queued ones) to avoid
        // duplicating approved/published/failed slots that are also in the response.
        set((state: any) => {
          const all: ScheduleSlot[] = state.upcomingSlots;
          const otherPlatforms = all.filter(
            (s: ScheduleSlot) => s.platform !== platform,
          );
          return {
            upcomingSlots: [...otherPlatforms, ...slots].sort(
              (a: ScheduleSlot, b: ScheduleSlot) =>
                new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
            ),
            isLoading: false,
          };
        });
      } catch (err: any) {
        set({ error: err.message, isLoading: false });
      }
    },

    cancelSlot: async (slotId: string) => {
      set({ isLoading: true, error: null });
      try {
        await scheduleApi.cancelSlot(slotId);
        set((s: any) => ({
          upcomingSlots: s.upcomingSlots.filter((slot: ScheduleSlot) => slot.id !== slotId),
          isLoading: false,
        }));
      } catch (err: any) {
        set({ error: err.message, isLoading: false });
      }
    },

    rescheduleSlot: async (slotId: string, scheduledAt: string) => {
      set({ isLoading: true, error: null });
      try {
        const updated = await scheduleApi.rescheduleSlot(slotId, scheduledAt);
        set((s: any) => ({
          upcomingSlots: s.upcomingSlots
            .map((slot: ScheduleSlot) =>
              slot.id === slotId ? { ...slot, scheduledAt: updated.scheduledAt, status: 'queued' } : slot,
            )
            .sort(
              (a: ScheduleSlot, b: ScheduleSlot) =>
                new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
            ),
          isLoading: false,
        }));
      } catch (err: any) {
        set({ error: err.message, isLoading: false });
      }
    },

    unapproveDraftFromSlot: async (userId: string, draftId: string) => {
      set({ isLoading: true, error: null });
      try {
        await draftsApi.unapproveDraft(draftId);
        // Remove related slots
        set((s: any) => ({
          upcomingSlots: s.upcomingSlots.filter(
            (slot: ScheduleSlot) => slot.draftId !== draftId,
          ),
          isLoading: false,
        }));
        // Re-fetch drafts to pick up the unapproved one in the review queue
        const store = get() as any;
        if (store.fetchDrafts) {
          store.fetchDrafts(userId);
        }
      } catch (err: any) {
        set({ error: err.message, isLoading: false });
      }
    },
  };
}
