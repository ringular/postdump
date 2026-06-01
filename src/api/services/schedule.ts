// ============================================================
// Schedule API Service
// ============================================================
import { get, patch, post, del } from './api';

export interface ScheduleConfig {
  timezone: string;
  frequencyCaps: Record<string, any> | null;
}

export interface ScheduleSlot {
  id: string;
  draftId: string;
  platform: 'linkedin' | 'x';
  scheduledAt: string;
  status: 'queued' | 'published' | 'failed' | 'cancelled';
  draft?: {
    id: string;
    content: string;
    platform: string;
  };
}

export async function getScheduleConfig(userId: string): Promise<ScheduleConfig> {
  const { timezone, frequencyCaps } = await get<{ timezone: string; frequencyCaps: any }>('/schedule/config', { userId });
  return { timezone, frequencyCaps };
}

export async function updateScheduleConfig(userId: string, config: Partial<ScheduleConfig>): Promise<ScheduleConfig> {
  const res = await patch<{ config: ScheduleConfig }>('/schedule/config', { userId, ...config });
  return res.config;
}

export async function listScheduleSlots(userId: string, platform?: string): Promise<ScheduleSlot[]> {
  const { slots } = await get<{ slots: any[] }>('/schedule', { userId, ...(platform ? { platform } : {}) });
  return slots.map((s) => ({
    id: s.id,
    draftId: s.draftId,
    platform: s.platform,
    scheduledAt: s.scheduledAt,
    status: s.status,
    draft: s.draft
      ? {
          id: s.draft.id,
          content: s.draft.content,
          platform: s.draft.platform,
        }
      : undefined,
  }));
}

export async function scheduleDraft(userId: string, draftId: string, platform: 'linkedin' | 'x', scheduledAt: string): Promise<ScheduleSlot> {
  const { slot } = await post<{ slot: any }>('/schedule', { userId, draftId, platform, scheduledAt });
  return mapSlot(slot);
}

export async function rebalanceSchedule(userId: string, platform: 'linkedin' | 'x'): Promise<ScheduleSlot[]> {
  const { slots } = await post<{ slots: any[]; rebalanced: number }>('/schedule/rebalance', { userId, platform });
  return (slots || []).map(mapSlot);
}

export async function cancelSlot(slotId: string): Promise<void> {
  await del(`/schedule/${slotId}`);
}

export async function rescheduleSlot(slotId: string, scheduledAt: string): Promise<ScheduleSlot> {
  const { slot } = await patch<{ slot: any }>(`/schedule/${slotId}/reschedule`, { scheduledAt });
  return mapSlot(slot);
}

export async function getPauseStatus(userId: string): Promise<boolean> {
  const res = await get<{ isPaused: boolean }>('/schedule/pause', { userId });
  return res.isPaused;
}

export async function setPauseStatus(userId: string, isPaused: boolean): Promise<boolean> {
  const res = await patch<{ isPaused: boolean }>('/schedule/pause', { userId, isPaused });
  return res.isPaused;
}

function mapSlot(s: any): ScheduleSlot {
  return {
    id: s.id,
    draftId: s.draftId,
    platform: s.platform,
    scheduledAt: s.scheduledAt,
    status: s.status,
    draft: s.draft,
  };
}
