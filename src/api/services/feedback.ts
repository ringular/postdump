// ============================================================
// Feedback API Service
// ============================================================
import { get } from './api';

export interface FeedbackHistory {
  summary: {
    totalRejected: number;
    reasonCounts: Record<string, number>;
  };
  patterns: {
    preferShorter?: boolean;
    toneWarning?: boolean;
    stayOnTopic?: boolean;
    avoidGeneric?: boolean;
  };
  recentRejections: Array<{
    content: string;
    reason: string;
    text: string;
    createdAt: string;
  }>;
}

export async function getRejectionHistory(userId: string, limit = 20): Promise<FeedbackHistory> {
  return get<FeedbackHistory>(`/feedback/history/${userId}`, { limit: String(limit) });
}
