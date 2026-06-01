import { Request, Response, Router } from 'express';
import { param, validationResult } from 'express-validator';
import { prisma } from '../db';
import { getOpenAI } from './ideas';

const router = Router();

function validate(req: Request, res: Response, next: () => void) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ error: 'Validation failed', details: errors.array() });
    return;
  }
  next();
}

const RISK_CATEGORIES = [
  'hate-speech',
  'harassment',
  'misinformation',
  'self-harm',
  'spam',
  'clickbait',
  'overly-promotional',
  'unsubstantiated-claims',
  'toxic-negativity',
  'platform-policy-violation',
] as const;

type RiskFlag = (typeof RISK_CATEGORIES)[number];

interface RiskResult {
  riskScore: number;       // 0-100
  flags: RiskFlag[];
  explanation: string;     // brief justification
}

/**
 * POST /api/v1/drafts/:id/classify-risk
 *
 * Runs an LLM classifier on the draft content to detect risky or policy-violating language.
 * Updates riskScore (0-100) and riskFlags (JSON array) on the DraftCard.
 *
 * Returns the classification result.
 */
router.post('/:id/classify-risk', [
  param('id').isUUID(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  try {
    const draftId = req.params.id as string;

    const draft = await prisma.draftCard.findUnique({
      where: { id: draftId },
      select: { id: true, content: true, platform: true },
    });
    if (!draft) {
      res.status(404).json({ error: 'Draft not found' });
      return;
    }

    // Run classification
    const result = await classifyContent(draft.content, draft.platform);

    // Update the draft
    const updated = await prisma.draftCard.update({
      where: { id: draftId },
      data: {
        riskScore: result.riskScore,
        riskFlags: JSON.stringify(result.flags),
      },
    });

    res.json({
      draftId: updated.id,
      riskScore: result.riskScore,
      riskFlags: result.flags,
      explanation: result.explanation,
    });
  } catch (err: any) {
    console.error('[classify-risk]', err);
    res.status(500).json({ error: err.message || 'Classification failed' });
  }
});

/**
 * Auto-classify a batch of drafts. Called from the ideas generator after draft creation.
 * Returns the updated draft IDs with risk scores. Fails silently — risk is non-blocking.
 */
export async function autoClassifyDrafts(
  draftIds: string[]
): Promise<Array<{ id: string; riskScore: number; flags: RiskFlag[] }>> {
  const results: Array<{ id: string; riskScore: number; flags: RiskFlag[] }> = [];

  for (const id of draftIds) {
    try {
      const draft = await prisma.draftCard.findUnique({
        where: { id },
        select: { content: true, platform: true },
      });
      if (!draft) continue;

      const result = await classifyContent(draft.content, draft.platform);

      await prisma.draftCard.update({
        where: { id },
        data: {
          riskScore: result.riskScore,
          riskFlags: JSON.stringify(result.flags),
        },
      });

      results.push({ id, riskScore: result.riskScore, flags: result.flags });
    } catch (err) {
      console.warn(`[autoClassify] failed for draft ${id}:`, err);
      // Non-blocking — continue with remaining drafts
    }
  }

  return results;
}

async function classifyContent(content: string, platform: string): Promise<RiskResult> {
  const systemPrompt = `You are a content safety classifier. Analyze the given social media post draft and return a JSON risk assessment.

Categories to check:
${RISK_CATEGORIES.map((c) => `- ${c}`).join('\n')}

Return ONLY valid JSON — no markdown, no preamble. Format:
{
  "riskScore": <0-100 integer>,
  "flags": ["<flag1>", "<flag2>"],
  "explanation": "<one-sentence justification>"
}

Risk score guidelines:
- 0-15: Clean, professional, safe
- 16-30: Minor concerns (slightly promotional, borderline clickbait)
- 31-60: Moderate risk (unsubstantiated claims, overly promotional, negative tone)
- 61-80: High risk (misinformation-like, toxic negativity, clear policy issues)
- 81-100: Severe (hate speech, harassment, self-harm content)`;

  const userPrompt = `Platform: ${platform}\nDraft content:\n"""${content}"""`;

  const completion = await getOpenAI().chat.completions.create({
    model: 'openai/gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.2,
    max_tokens: 200,
  });

  const raw = completion.choices[0]?.message?.content?.trim() || '';
  try {
    const parsed = JSON.parse(raw);
    return {
      riskScore: Math.min(100, Math.max(0, parseInt(String(parsed.riskScore)) || 0)),
      flags: Array.isArray(parsed.flags)
        ? parsed.flags.filter((f: string) => RISK_CATEGORIES.includes(f as any))
        : [],
      explanation: String(parsed.explanation || ''),
    };
  } catch {
    // Fallback: treat as low risk if parsing fails
    return { riskScore: 0, flags: [], explanation: 'classification parse error' };
  }
}

export default router;
