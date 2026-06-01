// ============================================================
// PostDump Core Types
// Phase 1 domain types — aligned with product spec v1.0
// ============================================================

// --- User & Onboarding ---

export interface User {
  id: string;
  email?: string;
  timezone: string; // IANA timezone, e.g. "Asia/Singapore"
  createdAt: string;
}

export interface OnboardingState {
  isComplete: boolean;
  currentStep: 'welcome' | 'tone' | 'connect' | 'analysis' | 'complete';
}

// --- Tone Profile ---

export type ToneProfile = {
  id: string;
  userId: string;
  platform: 'linkedin' | 'x';
  style: {
    formality: number; // 0-100 (casual to formal)
    dataVsStory: number; // 0-100 (data-driven to story-driven)
    safety: number; // 0-100 (provocative to safe)
    humor: number; // 0-100 (humorous to serious)
  };
  nicheTags: string[];
  forbiddenTopics: string[];
  forbiddenWords: string[];
  goldStandardPosts: string[];
  lastUpdated: string;
};

export interface Guardrails {
  forbiddenTopics: string[];
  forbiddenWords: string[];
  factualAccuracy: boolean;
  riskFlagging: boolean;
}

// --- Dump ---

export type DumpInputType = 'voice' | 'text' | 'link' | 'photo';

export interface Dump {
  id: string;
  userId: string;
  inputType: DumpInputType;
  rawContent: string;
  audioUrl?: string; // Local file path or S3 URL
  linkMetadata?: {
    url: string;
    title?: string;
    description?: string;
    favicon?: string;
  };
  photoUrl?: string;
  status: 'local' | 'syncing' | 'synced' | 'failed';
  createdAt: string;
}

// --- Draft ---

export type DraftStatus = 'draft' | 'approved' | 'rejected' | 'scheduled' | 'posted' | 'failed';
export type DraftPlatform = 'linkedin' | 'x';

export interface Draft {
  id: string;
  userId: string;
  dumpId: string;
  platform: DraftPlatform;
  content: string;
  mediaUrls?: string[];
  status: DraftStatus;
  feedback?: {
    reason: 'wrong-tone' | 'too-long' | 'off-topic' | 'generic' | 'inaccurate' | 'other';
    text?: string;
  };
  revisionCount: number;
  scheduledAt?: string;
  createdAt: string;
  updatedAt: string;
}

// --- Reply ---

export interface ReplySuggestion {
  id: string;
  userId: string;
  sourcePostId: string;
  sourcePlatform: DraftPlatform;
  sourcePostContent: string;
  sourcePostAuthor?: {
    name: string;
    handle?: string;
    avatarUrl?: string;
  };
  replyContent: string;
  status: DraftStatus;
  feedback?: Draft['feedback'];
  createdAt: string;
}

// --- Schedule ---

export interface ScheduleConfig {
  timezone: string;
  maxPostsPerDay: number;
  days: {
    day: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
    enabled: boolean;
    times: string[]; // HH:mm format
  }[];
}

export interface ScheduledPost {
  id: string;
  draftId: string;
  platform: DraftPlatform;
  scheduledAt: string;
  postedAt?: string;
  status: 'queued' | 'posted' | 'failed' | 'cancelled';
}

// --- App Config ---

export interface PlatformConnection {
  provider: 'linkedin' | 'x';
  isConnected: boolean;
  lastSyncedAt?: string;
}
