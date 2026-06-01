import { Request, Response, Router } from 'express';
import { query, validationResult } from 'express-validator';
import { prisma } from '../db';

const router = Router();

function validate(req: Request, res: Response, next: () => void) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ error: 'Validation failed', details: errors.array() });
    return;
  }
  next();
}

/**
 * GET /api/feedback/history/:userId
 * Returns aggregated rejection patterns for a user to prime the AI draft generator.
 *
 * Query params:
 *   limit — max rejected drafts to return (default 20)
 *
 * Response:
 *   {
 *     summary: { totalRejected, reasonCounts: { 'too-long': 3, ... } },
 *     patterns: { avoidPhrases: [...], preferShorter: boolean, ... },
 *     recentRejections: [{ content, reason, text, createdAt }]
 *   }
 */
router.get('/history/:userId', [
  query('limit').optional().isInt({ min: 1, max: 100 }),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.userId as string;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);

    const rejected = await prisma.draftCard.findMany({
      where: {
        userId,
        status: 'rejected',
        feedback: { not: null },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
    });

    // Build reason counts
    const reasonCounts: Record<string, number> = {};
    const rejectedSamples: Array<{ content: string; reason: string; text: string; createdAt: string }> = [];

    for (const d of rejected) {
      let fb: { reason?: string; text?: string } = {};
      try {
        fb = JSON.parse(d.feedback || '{}');
      } catch { /* ignore malformed JSON */ }

      const reason = fb.reason || 'unspecified';
      reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;

      rejectedSamples.push({
        content: d.content.substring(0, 200), // first 200 chars for context
        reason,
        text: fb.text || '',
        createdAt: d.createdAt.toISOString(),
      });
    }

    // Derive patterns from rejection data
    const patterns: Record<string, any> = {};

    if (reasonCounts['too-long'] || reasonCounts['verbose']) {
      patterns.preferShorter = true;
    }
    if (reasonCounts['wrong-tone'] || reasonCounts['too-formal'] || reasonCounts['too-casual']) {
      patterns.toneWarning = true;
    }
    if (reasonCounts['off-topic'] || reasonCounts['irrelevant']) {
      patterns.stayOnTopic = true;
    }
    if (reasonCounts['generic']) {
      patterns.avoidGeneric = true;
    }

    res.json({
      summary: {
        totalRejected: rejected.length,
        reasonCounts,
      },
      patterns,
      recentRejections: rejectedSamples,
    });
  } catch (err: any) {
    console.error('[feedback history]', err);
    res.status(500).json({ error: err.message || 'Internal error' });
  }
});

export default router;
