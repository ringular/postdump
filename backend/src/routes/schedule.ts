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

/* ─── Get posting schedule config ─── */
router.get('/config', async (req: Request, res: Response): Promise<void> => {
  const userId = (req.query.userId as string) || '';
  if (!userId) {
    res.status(422).json({ error: 'Missing userId' });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }

  res.json({
    timezone: user.timezone,
    frequencyCaps: user.frequencyCaps ? JSON.parse(user.frequencyCaps) : null,
  });
});

/* ─── Update schedule config ─── */
router.patch('/config', [
  body('userId').isString(),
  body('timezone').optional().isString(),
  body('frequencyCaps').optional().isObject(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { userId, timezone, frequencyCaps } = req.body;

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(timezone ? { timezone } : {}),
      ...(frequencyCaps ? { frequencyCaps: JSON.stringify(frequencyCaps) } : {}),
    },
  });

  res.json({ config: { timezone: user.timezone, frequencyCaps: user.frequencyCaps ? JSON.parse(user.frequencyCaps) : null } });
});

/* ─── List upcoming schedule slots ─── */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const userId = (req.query.userId as string) || '';
  if (!userId) {
    res.status(422).json({ error: 'Missing userId' });
    return;
  }

  const where: { userId: string; status: { in: string[] }; platform?: string } = {
    userId,
    status: { in: ['queued', 'failed'] },
  };
  const platformParam = req.query.platform as string | undefined;
  if (platformParam) where.platform = platformParam;

  const slots = await prisma.scheduleSlot.findMany({
    where,
    include: { draft: true },
    orderBy: { scheduledAt: 'asc' },
  });
  res.json({ slots });
});

/* ─── Schedule a draft ─── */
router.post('/', [
  body('userId').isString(),
  body('draftId').isUUID(),
  body('platform').isIn(['linkedin', 'x']),
  body('scheduledAt').isISO8601(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { userId, draftId, platform, scheduledAt } = req.body;

  const slot = await prisma.scheduleSlot.create({
    data: {
      userId,
      draftId,
      platform,
      scheduledAt: new Date(scheduledAt),
      status: 'queued',
    },
    include: { draft: true },
  });

  await prisma.draftCard.update({
    where: { id: draftId },
    data: { status: 'scheduled', scheduledAt: new Date(scheduledAt) },
  });

  res.status(201).json({ slot });
});

/* ─── Rebalance: redistribute all queued slots per frequency config ─── */
router.post('/rebalance', [
  body('userId').isString(),
  body('platform').isIn(['linkedin', 'x']),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { userId, platform } = req.body;

  // 1. Read the user's frequency config
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }

  const caps = user.frequencyCaps ? JSON.parse(user.frequencyCaps) : {};
  const interval: string = caps[platform]?.interval || 'daily';
  const frequency: number = caps[platform]?.frequency || 2;

  // 2. Compute the gap in ms between posts
  const intervalMs: Record<string, number> = {
    daily:   24 * 60 * 60 * 1000,
    weekly:  7 * 24 * 60 * 60 * 1000,
    monthly: 30 * 24 * 60 * 60 * 1000,
  };
  const periodMs = intervalMs[interval] || intervalMs.daily;
  const gapMs = Math.floor(periodMs / frequency);

  // 3. Gather all queued slots for this platform, plus approved drafts with no slot
  const queuedSlots = await prisma.scheduleSlot.findMany({
    where: { userId, platform, status: 'queued' },
    orderBy: { scheduledAt: 'asc' },
    include: { draft: true },
  });

  const approvedDraftsWithoutSlot = await prisma.draftCard.findMany({
    where: {
      userId,
      platform,
      status: 'approved',
      scheduleSlots: { none: { status: 'queued' } },
    },
  });

  // 4. Merge into a single ordered list of draftIds to schedule
  //    Keep existing slot order, then append newly approved drafts by updatedAt
  const draftIds: string[] = [
    ...queuedSlots.map((s) => s.draftId),
    ...approvedDraftsWithoutSlot.map((d) => d.id),
  ];

  if (draftIds.length === 0) {
    // Nothing to schedule
    const slots = await prisma.scheduleSlot.findMany({
      where: { userId, status: { in: ['queued', 'failed'] } },
      include: { draft: true },
      orderBy: { scheduledAt: 'asc' },
    });
    res.json({ slots, rebalanced: 0 });
    return;
  }

  // 5. Pick reasonable posting hours (9am-8pm local, but we use UTC for now)
  //    Start from next half-hour at least 30 min from now
  const now = new Date();
  const ms30 = 30 * 60 * 1000;
  let cursor = new Date(Math.ceil((now.getTime() + ms30) / ms30) * ms30);

  // Helper: advance cursor to next valid posting hour (9-20)
  function advanceToPostingHours(d: Date): Date {
    const hour = d.getUTCHours();
    if (hour < 9) {
      d.setUTCHours(9, 0, 0, 0);
    } else if (hour >= 20) {
      // Move to 9am next day
      d.setUTCDate(d.getUTCDate() + 1);
      d.setUTCHours(9, 0, 0, 0);
    }
    return d;
  }

  cursor = advanceToPostingHours(cursor);

  // 6. Delete existing queued slots for this platform (we'll recreate them)
  await prisma.scheduleSlot.deleteMany({
    where: { userId, platform, status: 'queued' },
  });

  // 7. Create new slots spaced by gapMs
  const newSlots = [];
  for (const draftId of draftIds) {
    cursor = advanceToPostingHours(cursor);
    const scheduledAt = new Date(cursor);

    const slot = await prisma.scheduleSlot.create({
      data: {
        userId,
        draftId,
        platform,
        scheduledAt,
        status: 'queued',
      },
      include: { draft: true },
    });

    await prisma.draftCard.update({
      where: { id: draftId },
      data: { status: 'scheduled', scheduledAt },
    });

    newSlots.push(slot);

    // Advance cursor by gap
    cursor = new Date(cursor.getTime() + gapMs);
  }

  res.json({ slots: newSlots, rebalanced: newSlots.length });
});

/* ─── Cancel a slot ─── */
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  const slot = await prisma.scheduleSlot.update({
    where: { id: req.params.id as string },
    data: { status: 'cancelled' },
  });
  await prisma.draftCard.update({
    where: { id: slot.draftId },
    data: { status: 'approved', scheduledAt: null },
  });
  res.json({ cancelled: true });
});

/* ─── Kill switch: pause/resume automated posting ─── */
router.get('/pause', async (req: Request, res: Response): Promise<void> => {
  const userId = (req.query.userId as string) || '';
  if (!userId) {
    res.status(422).json({ error: 'Missing userId' });
    return;
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }
  res.json({ isPaused: user.isPaused });
});

router.patch('/pause', [
  body('userId').isString(),
  body('isPaused').isBoolean(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { userId, isPaused } = req.body;
  const user = await prisma.user.update({
    where: { id: userId },
    data: { isPaused },
  });

  // If resuming, trigger rebalance for both platforms
  if (!isPaused) {
    // We'll just return; frontend handles the rebalance call
  }

  res.json({ isPaused: user.isPaused });
});
router.patch('/:id/reschedule', [
  param('id').isUUID(),
  body('scheduledAt').isISO8601(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { scheduledAt } = req.body;

  const slot = await prisma.scheduleSlot.update({
    where: { id: req.params.id as string },
    data: { scheduledAt: new Date(scheduledAt), status: 'queued' },
    include: { draft: true },
  });

  await prisma.draftCard.update({
    where: { id: slot.draftId },
    data: { scheduledAt: new Date(scheduledAt), status: 'scheduled' },
  });

  res.json({ slot });
});

export default router;
