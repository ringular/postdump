import { Request, Response, Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import OpenAI from 'openai';
import { prisma } from '../db';
import {
  buildSystemPrompt,
  buildUserPrompt,
  buildLinkUserPrompt,
  type FeedbackContext,
} from '../prompts';
import { scrapeUrl } from '../scrape';
import { autoClassifyDrafts } from './risk';

const router = Router();

// Lazy-initialize OpenAI client configured for OpenRouter
let openai: OpenAI | null = null;
export function getOpenAI(): OpenAI {
  if (!openai) {
    const key = process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY;
    if (!key) throw new Error('OPENROUTER_API_KEY (or OPENAI_API_KEY) not configured');
    openai = new OpenAI({
      apiKey: key,
      baseURL: 'https://openrouter.ai/api/v1',
    });
  }
  return openai;
}

// Types (mirroring mobile app types for API contract)
interface GenerateDraftsRequest {
  rawInput: string;
  inputType: 'text' | 'voice' | 'link' | 'photo';
  platforms: ('linkedin' | 'x')[];
  toneProfile: {
    formality: 'casual' | 'neutral' | 'formal';
    verbosity: 'concise' | 'balanced' | 'detailed';
    emojiUsage: 'none' | 'minimal' | 'moderate' | 'heavy';
    personaName: string;
    personaDescription: string;
  };
  nicheTags: string[];
  guardrails: {
    noGoTopics: string[];
    bannedPhrases: string[];
    factualAccuracy: boolean;
  };
  userId: string;
  ideaCardId?: string;
}

interface DraftResponse {
  id: string;
  platform: 'linkedin' | 'x';
  body: string;
  threadCount?: number;
  status: 'draft';
  revisionCount: 0;
  createdAt: string;
}

// ────────────────────────────────────────────────────────────
// Prompt logic lives in ../prompts.ts (canonical source)
// ────────────────────────────────────────────────────────────

function validate(req: Request, res: Response, next: () => void) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ error: 'Validation failed', details: errors.array() });
    return;
  }
  next();
}

/* ─── Create an IdeaCard ─── */
router.post('/', [
  body('userId').notEmpty().isString(),
  body('inputType').isIn(['voice', 'text', 'link', 'photo']),
  body('rawContent').notEmpty().isString(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, inputType, rawContent, ...rest } = req.body;

    await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: { id: userId },
    });

    const idea = await prisma.ideaCard.create({
      data: {
        userId,
        inputType,
        rawContent,
        linkMetadata: rest.linkMetadata ? JSON.stringify(rest.linkMetadata) : null,
        imageUrl: rest.imageUrl || null,
        status: 'syncing',
      },
    });

    res.status(201).json({
      success: true,
      ideaId: idea.id,
      message: 'Idea captured. Use POST /ideas/:id/generate to run AI.',
    });
  } catch (err: any) {
    console.error('[ideas POST]', err);
    res.status(500).json({ error: err.message || 'Internal error' });
  }
});

/* ─── AI Generate Drafts for an IdeaCard ─── */
router.post('/:id/generate', [
  body('userId').isString(),
  body('platforms').isArray({ min: 1 }),
  body('toneProfile').isObject(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, platforms, toneProfile, nicheTags = [], guardrails, likedPosts = [] } = req.body;
    const ideaId = req.params.id as string;

    // Fetch the idea card
    const idea = await prisma.ideaCard.findUnique({ where: { id: ideaId } });
    if (!idea) { res.status(404).json({ error: 'Idea not found' }); return; }

    // ── Link scraping ──
    // For link dumps, fetch the article so the AI can write informed drafts.
    // The URL lives in linkMetadata (JSON); rawContent holds the user's reaction.
    let scrapedArticle: { title: string; description: string; bodyText: string; siteName: string } | null = null;
    if (idea.inputType === 'link' && idea.linkMetadata) {
      try {
        const meta = JSON.parse(idea.linkMetadata);
        if (meta.url) {
          const result = await scrapeUrl(meta.url);
          if (result) {
            scrapedArticle = result;
            // Persist the enriched metadata
            await prisma.ideaCard.update({
              where: { id: ideaId },
              data: { linkMetadata: JSON.stringify({ ...meta, title: result.title, description: result.description, favicon: result.favicon }) },
            });
          }
        }
      } catch (err) {
        console.error('[ideas generate] link scrape error:', err);
      }
    }

    const drafts: DraftResponse[] = [];

    // ── Feedback loop: query recent rejections to prime the AI ──
    let feedbackCtx: FeedbackContext | null = null;
    try {
      const rejected = await prisma.draftCard.findMany({
        where: { userId, status: 'rejected', feedback: { not: null } },
        orderBy: { updatedAt: 'desc' },
        take: 15,
        select: { content: true, feedback: true },
      });

      if (rejected.length > 0) {
        const reasonCounts: Record<string, number> = {};
        const recentExamples: Array<{ content: string; reason: string }> = [];

        for (const d of rejected) {
          let fb: { reason?: string; text?: string } = {};
          try { fb = JSON.parse(d.feedback || '{}'); } catch { /* skip */ }
          const reason = fb.reason || 'unspecified';
          reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
          recentExamples.push({ content: d.content, reason });
        }

        feedbackCtx = {
          totalRejected: rejected.length,
          preferShorter: !!(reasonCounts['too-long']),
          toneWarning: !!(reasonCounts['wrong-tone'] || reasonCounts['too-formal'] || reasonCounts['too-casual']),
          stayOnTopic: !!(reasonCounts['off-topic']),
          avoidGeneric: !!(reasonCounts['generic']),
          recentExamples,
        };
      }
    } catch (err) {
      console.warn('[feedback fetch]', err);
      // Non-critical — continue generation without feedback
    }

    for (const platform of platforms) {
      const systemPrompt = buildSystemPrompt(platform, toneProfile, nicheTags, guardrails || {}, feedbackCtx, likedPosts);
      const userPrompt = scrapedArticle
        ? buildLinkUserPrompt(idea.rawContent, scrapedArticle, null, platform)
        : buildUserPrompt(idea.rawContent, platform);

      // Build message content — include image for photo dumps
      const userContent: any[] = [{ type: 'text', text: userPrompt }];
      if (idea.inputType === 'photo' && idea.imageUrl) {
        // Prepend a vision prompt for the image
        const baseUrl = process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3001}`;
        userContent.unshift(
          { type: 'text', text: 'Analyze this photo and use its contents to inform the post:' },
          { type: 'image_url', image_url: { url: `${baseUrl}${idea.imageUrl}` } },
        );
      }

      const completion = await getOpenAI().chat.completions.create({
        model: 'openai/gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
        temperature: 0.85,
        max_tokens: 800,
      });

      const body = completion.choices[0]?.message?.content?.trim() || '';
      const threadCount = platform === 'x' ? (body.split('---').length > 1 ? body.split('---').length : undefined) : undefined;

      const draft = await prisma.draftCard.create({
        data: {
          userId,
          ideaCardId: ideaId,
          platform,
          content: body,
          media: null,
          status: 'draft',
          revisionCount: 0,
          threadCount: threadCount ?? null,
        },
      });

      drafts.push({
        id: draft.id,
        platform,
        body: draft.content,
        threadCount,
        status: 'draft',
        revisionCount: 0,
        createdAt: draft.createdAt.toISOString(),
      });
    }

    // Mark idea as synced
    await prisma.ideaCard.update({
      where: { id: ideaId },
      data: { status: 'synced' },
    });

    // ── Risk classification (non-blocking — fire and forget) ──
    const draftIds = drafts.map((d) => d.id);
    autoClassifyDrafts(draftIds).catch((err) => {
      console.warn('[risk classify] background classification failed:', err);
    });

    res.json({ success: true, ideaId, drafts });
  } catch (err: any) {
    console.error('[ideas generate]', err);
    res.status(500).json({ error: err.message || 'Generation failed' });
  }
});

/* ─── Refine a draft (no LLM — appends instruction to existing content) ─── */
router.post('/:id/refine', [
  body('draftId').isUUID(),
  body('instruction').notEmpty().isString(),
  body('platform').isIn(['linkedin', 'x']),
  body('toneProfile').isObject(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  try {
    const { draftId, instruction } = req.body;

    const draft = await prisma.draftCard.findUnique({ where: { id: draftId } });
    if (!draft) { res.status(404).json({ error: 'Draft not found' }); return; }

    // Append the instruction to the existing content — no LLM call
    const newContent = `${draft.content}\n\n${instruction}`;

    const updated = await prisma.draftCard.update({
      where: { id: draftId },
      data: {
        content: newContent,
        revisionCount: { increment: 1 },
        status: 'draft',
      },
    });

    res.json({
      success: true,
      draft: updated,
      instruction,
    });
  } catch (err: any) {
    console.error('[ideas refine]', err);
    res.status(500).json({ error: err.message || 'Refinement failed' });
  }
});

/* ─── List IdeaCards for user ─── */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const userId = (req.query.userId as string) || '';
  if (!userId) {
    res.status(422).json({ error: 'Missing userId query param' });
    return;
  }
  const ideas = await prisma.ideaCard.findMany({
    where: { userId },
    include: { draftCards: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ ideas });
});

/* ─── Get single idea with drafts ─── */
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const idea = await prisma.ideaCard.findUnique({
    where: { id: req.params.id as string },
    include: { draftCards: true },
  });
  if (!idea) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json({ idea });
});

export default router;
