import { Request, Response, Router } from 'express';
import { body, param, validationResult } from 'express-validator';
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

/* ─── List drafts (review queue) ─── */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const userId = (req.query.userId as string) || '';
  if (!userId) {
    res.status(422).json({ error: 'Missing userId' });
    return;
  }

  const where: { userId: string; status?: string; platform?: string } = { userId };
  const statusParam = req.query.status as string | undefined;
  const platformParam = req.query.platform as string | undefined;
  if (statusParam) where.status = statusParam;
  if (platformParam) where.platform = platformParam;

  const drafts = await prisma.draftCard.findMany({
    where,
    include: { ideaCard: true },
    orderBy: { updatedAt: 'desc' },
  });
  res.json({ drafts });
});

/* ─── Get single draft ─── */
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const draft = await prisma.draftCard.findUnique({
    where: { id: req.params.id as string },
    include: { ideaCard: true, scheduleSlots: true },
  });
  if (!draft) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ draft });
});

/* ─── Approve draft ─── */
router.patch('/:id/approve', [
  param('id').isUUID(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { scheduledAt } = req.body; // optional ISO string
  const draft = await prisma.draftCard.update({
    where: { id: req.params.id as string },
    data: {
      status: 'approved',
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    },
  });
  res.json({ draft });
});

/* ─── Reject draft + feedback ─── */
router.patch('/:id/reject', [
  param('id').isUUID(),
  body('reason').optional().isIn(['wrong-tone', 'too-long', 'off-topic', 'generic', 'inaccurate', 'other']),
  body('text').optional().isString(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { reason, text } = req.body;
  const draft = await prisma.draftCard.update({
    where: { id: req.params.id as string },
    data: {
      status: 'rejected',
      feedback: JSON.stringify({ reason, text }),
    },
  });
  res.json({ draft });
});

/* ─── Refine draft ─── */
router.patch('/:id/refine', [
  param('id').isUUID(),
  body('instruction').notEmpty().isString(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { instruction } = req.body;
  const draft = await prisma.draftCard.update({
    where: { id: req.params.id as string },
    data: {
      status: 'draft',
      revisionCount: { increment: 1 },
    },
  });
  res.json({ draft, instruction });
});

/* ─── Delete draft ─── */
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  await prisma.draftCard.delete({ where: { id: req.params.id as string } });
  res.json({ deleted: true });
});

/* ─── Edit draft content + media ─── */
router.patch('/:id', [
  param('id').isUUID(),
  body('content').optional().isString(),
  body('media').optional(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { content, media } = req.body;
  const data: Record<string, any> = {};
  if (content !== undefined) data.content = content;
  if (media !== undefined) data.media = typeof media === 'string' ? media : JSON.stringify(media);

  if (Object.keys(data).length === 0) {
    res.status(422).json({ error: 'No fields to update' });
    return;
  }

  const draft = await prisma.draftCard.update({
    where: { id: req.params.id as string },
    data,
  });
  res.json({ draft });
});

/* ─── Unapprove — throw scheduled draft back to review queue ─── */
router.patch('/:id/unapprove', [
  param('id').isUUID(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const draftId = req.params.id as string;

  // Cancel any queued schedule slots for this draft
  await prisma.scheduleSlot.updateMany({
    where: { draftId, status: 'queued' },
    data: { status: 'cancelled' },
  });

  // Reset draft to review-ready state
  const draft = await prisma.draftCard.update({
    where: { id: draftId },
    data: {
      status: 'approved', // back to approved so it can be refined
      scheduledAt: null,
    },
  });

  res.json({ draft, unapproved: true });
});

export default router;
