// ============================================================
// Replies API Service — maps server reply data → Draft objects
// ============================================================
import { get, patch } from './api';
import type { Draft, DraftStatus, SourcePostAuthor } from '@/store/slices/draftsSlice';

export interface DiscoverResponse {
  posts: Array<{
    id: string;
    platform: string;
    postData: {
      author: SourcePostAuthor;
      content: string;
      engagement: { likes: number; comments: number; shares: number };
      url: string;
      postedAt: string;
    };
  }>;
  replies: any[];
  source: 'fresh' | 'cached';
}

export interface ReplyListResponse {
  replies: Array<{
    id: string;
    userId: string;
    sourcePostId: string;
    sourcePlatform: string;
    sourcePostContent: string;
    sourcePostAuthor: string | null;
    replyContent: string;
    status: string;
    feedback: string | null;
    createdAt: string;
  }>;
}

function mapReplyToDraft(d: any): Draft {
  let feedback: { reason: string; text?: string } | undefined;
  try {
    if (d.feedback) feedback = JSON.parse(d.feedback);
  } catch { /* ignore */ }

  let author: SourcePostAuthor | null = null;
  try {
    author = d.sourcePostAuthor
      ? (typeof d.sourcePostAuthor === 'string' ? JSON.parse(d.sourcePostAuthor) : d.sourcePostAuthor)
      : null;
  } catch { /* ignore */ }

  return {
    id: d.id,
    draftType: 'reply',
    platform: (d.sourcePlatform === 'linkedin' || d.sourcePlatform === 'x') ? d.sourcePlatform : 'x',
    body: d.replyContent || '',
    status: (d.status as DraftStatus) || 'new',
    revisionCount: 0,
    riskScore: 0,
    riskFlags: [],
    createdAt: d.createdAt,
    updatedAt: d.createdAt,
    feedback,
    sourcePostId: d.sourcePostId,
    sourcePostContent: d.sourcePostContent,
    sourcePostAuthor: author || undefined,
  };
}

export async function discoverReplies(userId: string): Promise<DiscoverResponse> {
  return get<DiscoverResponse>('/replies/discover', { userId });
}

export async function listReplies(userId: string, status?: string): Promise<Draft[]> {
  const { replies } = await get<ReplyListResponse>('/replies', { userId, ...(status ? { status } : {}) });
  return replies.map(mapReplyToDraft);
}

export async function approveReply(replyId: string): Promise<Draft> {
  const { reply } = await patch<{ reply: any }>(`/replies/${replyId}`, { status: 'approved' });
  return mapReplyToDraft(reply);
}

export async function rejectReply(replyId: string, reason?: string, text?: string): Promise<Draft> {
  const { reply } = await patch<{ reply: any }>(`/replies/${replyId}`, { status: 'rejected', reason, text });
  return mapReplyToDraft(reply);
}

export async function refineReply(replyId: string, instruction?: string): Promise<Draft> {
  const { reply } = await patch<{ reply: any }>(`/replies/${replyId}`, {
    status: 'draft',
    instruction: instruction || undefined,
  });
  return mapReplyToDraft(reply);
}
