import { Request, Response, Router } from 'express';
import { body } from 'express-validator';
import { prisma } from '../db';

const router = Router();

/* ─── Publish post immediately (manual trigger) ───
 * POST /api/v1/posts/publish
 * Body: { draftId }
 */
router.post('/publish', async (req: Request, res: Response): Promise<void> => {
  const { draftId } = req.body;
  if (!draftId) { res.status(422).json({ error: 'Missing draftId' }); return; }

  const draft = await prisma.draftCard.findUnique({ where: { id: draftId } });
  if (!draft) { res.status(404).json({ error: 'Draft not found' }); return; }

  // Phase 1: mark as posted but don't actually call platform APIs yet (need OAuth)
  const updated = await prisma.draftCard.update({
    where: { id: draftId },
    data: { status: 'posted', updatedAt: new Date() },
  });

  res.json({ posted: true, draft: updated });
});

/* ─── List published post history ─── */
router.get('/history', async (req: Request, res: Response): Promise<void> => {
  const userId = (req.query.userId as string) || '';
  if (!userId) {
    res.status(422).json({ error: 'Missing userId' });
    return;
  }

  const posts = await prisma.draftCard.findMany({
    where: { userId, status: 'posted' },
    orderBy: { updatedAt: 'desc' },
    include: { ideaCard: true },
  });
  res.json({ history: posts });
});

export default router;
