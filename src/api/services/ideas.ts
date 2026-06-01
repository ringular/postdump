// ============================================================
// API Service — Idea Generation & Refinement (v1 backend)
// ============================================================
import { get, post, uploadFile } from './api';

export interface ToneProfile {
  formality: 'casual' | 'neutral' | 'formal';
  verbosity: 'concise' | 'balanced' | 'detailed';
  emojiUsage: 'none' | 'minimal' | 'moderate' | 'heavy';
  personaName: string;
  personaDescription: string;
}

export interface Guardrails {
  noGoTopics: string[];
  bannedPhrases: string[];
  factualAccuracy: boolean;
}

export interface CreateIdeaPayload {
  userId: string;
  inputType: 'text' | 'voice' | 'link' | 'photo';
  rawContent: string;
  linkMetadata?: any;
  imageUrl?: string;
}

export interface CreateIdeaResponse {
  success: boolean;
  ideaId: string;
}

export interface LikedPost {
  id: string;
  content: string;
  platform: 'linkedin' | 'x';
  style: string;
}

export interface GenerateDraftsPayload {
  userId: string;
  platforms: ('linkedin' | 'x')[];
  toneProfile: ToneProfile;
  nicheTags?: string[];
  guardrails?: Guardrails;
  likedPosts?: LikedPost[];
}

export interface DraftResponse {
  id: string;
  platform: 'linkedin' | 'x';
  body: string;
  threadCount?: number;
  status: 'draft';
  revisionCount: 0;
  createdAt: string;
}

export interface GenerateDraftsResponse {
  success: boolean;
  ideaId: string;
  drafts: DraftResponse[];
}

export interface RefinePayload {
  draftId: string;
  instruction: string;
  platform: 'linkedin' | 'x';
  toneProfile: ToneProfile;
  nicheTags?: string[];
  guardrails?: Guardrails;
}

export interface RefineResponse {
  success: boolean;
  draft: {
    id: string;
    content: string;
    platform: string;
    status: string;
    revisionCount: number;
  };
  instruction: string;
}

/** Link preview metadata returned by /api/v1/scrape */
export interface ScrapedPreview {
  url: string;
  title: string;
  description: string;
  favicon: string;
  siteName: string;
}

class IdeasApi {
  async createIdea(payload: CreateIdeaPayload): Promise<CreateIdeaResponse> {
    return post<CreateIdeaResponse>('/ideas', payload);
  }

  async generateDrafts(ideaId: string, payload: GenerateDraftsPayload): Promise<GenerateDraftsResponse> {
    return post<GenerateDraftsResponse>(`/ideas/${ideaId}/generate`, payload);
  }

  async refineDraft(ideaId: string, payload: RefinePayload): Promise<RefineResponse> {
    return post<RefineResponse>(`/ideas/${ideaId}/refine`, payload);
  }

  async listIdeas(userId: string): Promise<any[]> {
    const { ideas } = await get<{ ideas: any[] }>('/ideas', { userId });
    return ideas;
  }

  async getIdea(ideaId: string): Promise<any> {
    const { idea } = await get<{ idea: any }>(`/ideas/${ideaId}`);
    return idea;
  }

  /** Upload a photo and return the backend image URL */
  async uploadPhoto(file: { uri: string; name: string; type: string }): Promise<{ success: boolean; imageUrl: string }> {
    return uploadFile('/upload', 'image', file);
  }

  /** Upload a document and return extracted text */
  async uploadDocument(file: { uri: string; name: string; type: string }): Promise<{ success: boolean; fileUrl: string; fileName: string; extractedText: string }> {
    return uploadFile('/upload/document', 'file', file);
  }

  /** Upload an audio file and return the backend URL */
  async uploadVoice(file: { uri: string; name: string; type: string }): Promise<{ success: boolean; fileUrl: string }> {
    return uploadFile('/upload/voice', 'file', file);
  }

  /** Scrape a URL for preview metadata (title, description, favicon) */
  async scrapeUrl(url: string): Promise<ScrapedPreview> {
    return post<ScrapedPreview>('/scrape', { url });
  }
}

export const ideasApi = new IdeasApi();

/** Stand-alone wrapper for media upload — convenience export */
export const uploadPhoto = ideasApi.uploadPhoto.bind(ideasApi);
export const uploadDocument = ideasApi.uploadDocument.bind(ideasApi);
export const uploadVoice = ideasApi.uploadVoice.bind(ideasApi);
