// ============================================================
// Drafts API Service
// ============================================================
import { get, patch, del } from './api';

export interface Draft {
  id: string;
  platform: 'linkedin' | 'x';
  body: string; // mapped from backend 'content'
  mediaUrl?: string;
  threadCount?: number;
  status: 'draft' | 'approved' | 'rejected' | 'scheduled' | 'posted';
  revisionCount: number;
  riskScore: number;
  riskFlags: string[];
  ideaCardId?: string;
  sourceDumpText?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DraftListResponse {
  drafts: Array<{
    id: string;
    platform: string;
    content: string;
    media: string | null;
    threadCount?: number;
    status: string;
    revisionCount: number;
    riskScore?: number;
    riskFlags?: string;
    ideaCard?: { id: string; rawContent: string };
    createdAt: string;
    updatedAt: string;
  }>;
}

export async function listDrafts(userId: string, filters?: { status?: string; platform?: string }): Promise<Draft[]> {
  const { drafts } = await get<DraftListResponse>('/drafts', { userId, ...filters });
  return drafts.map(mapBackendDraft);
}

export async function getDraft(draftId: string): Promise<Draft> {
  const { draft } = await get<{ draft: any }>(`/drafts/${draftId}`);
  return mapBackendDraft(draft);
}

export async function approveDraft(draftId: string, scheduledAt?: string): Promise<Draft> {
  const { draft } = await patch<{ draft: any }>(`/drafts/${draftId}/approve`, { scheduledAt });
  return mapBackendDraft(draft);
}

export async function rejectDraft(draftId: string, reason?: string, text?: string): Promise<Draft> {
  const { draft } = await patch<{ draft: any }>(`/drafts/${draftId}/reject`, { reason, text });
  return mapBackendDraft(draft);
}

export async function markRefining(draftId: string, instruction: string): Promise<Draft> {
  const { draft } = await patch<{ draft: any }>(`/drafts/${draftId}/refine`, { instruction });
  return mapBackendDraft(draft);
}

export async function deleteDraft(draftId: string): Promise<void> {
  await del(`/drafts/${draftId}`);
}

export async function updateDraft(draftId: string, data: { content?: string; media?: any }): Promise<Draft> {
  const { draft } = await patch<{ draft: any }>(`/drafts/${draftId}`, data);
  return mapBackendDraft(draft);
}

export async function unapproveDraft(draftId: string): Promise<Draft> {
  const { draft } = await patch<{ draft: any }>(`/drafts/${draftId}/unapprove`);
  return mapBackendDraft(draft);
}

function mapBackendDraft(d: any): Draft {
  let flags: string[] = [];
  try { flags = d.riskFlags ? JSON.parse(d.riskFlags) : []; } catch { /* ignore */ }

  return {
    id: d.id,
    platform: d.platform,
    body: d.content || d.body || '',
    mediaUrl: d.media || undefined,
    threadCount: d.threadCount ?? undefined,
    status: d.status === 'draft' ? 'new' : d.status,
    revisionCount: d.revisionCount ?? 0,
    riskScore: d.riskScore ?? 0,
    riskFlags: flags,
    ideaCardId: d.ideaCard?.id || undefined,
    sourceDumpText: d.ideaCard?.rawContent || undefined,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}
