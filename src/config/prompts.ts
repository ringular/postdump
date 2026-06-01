// ============================================================
// PostDump AI Prompt Config
// Canonical source for all AI prompt-building logic.
// Backend mirrors this at backend/src/prompts.ts
// ============================================================

export type Platform = 'linkedin' | 'x';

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

export const MODEL_CONFIG = {
  model: 'openai/gpt-4o-mini',
  temperature: 0.85,
  maxTokens: 800,
  provider: 'openrouter', // baseURL: https://openrouter.ai/api/v1
} as const;

// ─── Platform-specific prompt rules ─────────────────────────────

const LINKEDIN_RULES = `You are writing a LinkedIn post. Rules:
- Longer-form (150-500 words)
- Professional but human tone
- Structured: strong hook → body with insight/story → CTA
- Use line breaks for readability
- Avoid hashtags in the body (optional 2-3 at the end)
- Encourage engagement with a question or call-to-action`;

const X_RULES = `You are writing an X (Twitter) post. Rules:
- Concise, punchy, high-impact
- Maximum 280 characters per tweet
- Strong hook in first line
- Thread multiple tweets if idea exceeds 280 chars, separated by "---"
- No emojis unless explicitly allowed
- Max 1-2 hashtags, or none`;

const PLATFORM_RULES: Record<Platform, string> = {
  linkedin: LINKEDIN_RULES,
  x: X_RULES,
};

// ─── Prompt builders ────────────────────────────────────────────

export function buildToneSection(tone: ToneProfile): string {
  const lines: string[] = [
    `Formality: ${tone.formality}`,
    `Verbosity: ${
      tone.verbosity === 'concise'
        ? 'Keep it tight. Every word earns its place.'
        : tone.verbosity === 'detailed'
        ? 'Expand with depth and nuance.'
        : 'Balanced detail.'
    }`,
    `Emoji usage: ${tone.emojiUsage}`,
  ];
  if (tone.personaName) {
    lines.push(`Persona: ${tone.personaName}. ${tone.personaDescription}`);
  }
  return lines.join('\n');
}

export function buildNicheSection(nicheTags: string[]): string {
  if (!nicheTags.length) return '';
  return `Niche/topics: ${nicheTags.join(', ')}`;
}

export function buildGuardrailsSection(guardrails: Guardrails): string {
  const rules: string[] = [];
  if (guardrails.noGoTopics?.length) {
    rules.push(`NEVER mention or discuss: ${guardrails.noGoTopics.join(', ')}`);
  }
  if (guardrails.bannedPhrases?.length) {
    rules.push(`AVOID these phrases: ${guardrails.bannedPhrases.join(', ')}`);
  }
  if (guardrails.factualAccuracy) {
    rules.push(
      "Only make claims supported by the user's input. Do not invent data or statistics."
    );
  }
  return rules.join('\n');
}

/**
 * Build the full system prompt for AI draft generation.
 * This is the canonical source — backend mirrors this logic.
 */
export function buildSystemPrompt(
  platform: Platform,
  tone: ToneProfile,
  nicheTags: string[],
  guardrails: Guardrails
): string {
  const sections = [
    PLATFORM_RULES[platform],
    buildToneSection(tone),
    buildNicheSection(nicheTags),
    buildGuardrailsSection(guardrails),
  ].filter(Boolean);

  return `${sections.join('\n\n')}\n\nYou must ONLY output the post content. No markdown, no JSON, no preamble, no explanation. Raw text only.`;
}

/**
 * Build the user prompt wrapping the raw idea content.
 */
export function buildUserPrompt(
  rawContent: string,
  platform: Platform
): string {
  return `Transform the following raw idea into a ${platform} post:\n\n"""${rawContent}"""`;
}

/**
 * Build the refinement user prompt.
 */
export function buildRefineUserPrompt(
  instruction: string,
  currentContent: string,
  platform: Platform
): string {
  return `Revise the following ${platform} draft based on this instruction: "${instruction}"\n\nOriginal draft:\n"""${currentContent}"""`;
}