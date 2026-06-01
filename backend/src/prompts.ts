// Backend mirror of src/config/prompts.ts
// Used by routes/ideas.ts for AI generation

type Platform = 'linkedin' | 'x';

interface ToneProfile {
  formality: 'casual' | 'neutral' | 'formal';
  verbosity: 'concise' | 'balanced' | 'detailed';
  emojiUsage: 'none' | 'minimal' | 'moderate' | 'heavy';
  personaName: string;
  personaDescription: string;
}

interface Guardrails {
  noGoTopics: string[];
  bannedPhrases: string[];
  factualAccuracy: boolean;
}

const PLATFORM_RULES: Record<Platform, string> = {
  linkedin: `You are writing a LinkedIn post. Rules:
- Longer-form (150-500 words)
- Professional but human tone
- Structured: strong hook → body with insight/story → CTA
- Use line breaks for readability
- Avoid hashtags in the body (optional 2-3 at the end)
- Encourage engagement with a question or call-to-action`,
  x: `You are writing an X (Twitter) post. Rules:
- Concise, punchy, high-impact
- Maximum 280 characters per tweet
- Strong hook in first line
- Thread multiple tweets if idea exceeds 280 chars, separated by "---"
- No emojis unless explicitly allowed
- Max 1-2 hashtags, or none`,
};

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

function buildNicheSection(nicheTags: string[]): string {
  if (!nicheTags.length) return '';
  return `Niche/topics: ${nicheTags.join(', ')}`;
}

function buildGuardrailsSection(guardrails: Guardrails): string {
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
 * Builds a feedback-aware section based on the user's rejection history.
 * When recent rejections exist, the AI generation is primed to avoid past mistakes.
 */
export interface FeedbackContext {
  totalRejected: number;
  preferShorter?: boolean;
  toneWarning?: boolean;
  stayOnTopic?: boolean;
  avoidGeneric?: boolean;
  recentExamples: Array<{ content: string; reason: string }>;
}

export function buildFeedbackSection(fb: FeedbackContext | null): string {
  if (!fb || fb.totalRejected === 0) return '';

  const rules: string[] = ['\n## Rejection History (learn from past feedback):'];

  if (fb.preferShorter) {
    rules.push('- Keep it CONCISE. Previous drafts were rejected for being too long.');
  }
  if (fb.toneWarning) {
    rules.push('- Match the requested tone carefully. Wrong-tone drafts were rejected before.');
  }
  if (fb.stayOnTopic) {
    rules.push('- Stay tightly on topic. Off-topic drafts have been rejected.');
  }
  if (fb.avoidGeneric) {
    rules.push('- Be specific and original. Avoid generic, cliché, AI-sounding language. Generic drafts were rejected.');
  }

  // Inject 2-3 concrete examples of rejected drafts (truncated)
  if (fb.recentExamples.length > 0) {
    rules.push('\nExamples of PREVIOUSLY REJECTED content (do NOT produce anything like these):');
    for (const ex of fb.recentExamples.slice(0, 3)) {
      const preview = ex.content.substring(0, 120).replace(/\n/g, ' ');
      rules.push(`- [Rejected: ${ex.reason}] "${preview}..."`);
    }
  }

  return rules.join('\n');
}

/**
 * Builds a "gold standard" section from the user's liked sample posts.
 * These teach the AI what style the user prefers.
 */
interface LikedPost {
  id: string;
  content: string;
  platform: 'linkedin' | 'x';
  style: string;
}

export function buildLikedPostsSection(likedPosts: LikedPost[], platform: Platform): string {
  const platformPosts = likedPosts.filter((p) => p.platform === platform);
  if (!platformPosts.length) return '';

  const examples = platformPosts.slice(0, 5).map((p, i) => {
    const preview = p.content.substring(0, 200);
    return `${i + 1}. [Liked — ${p.style}] "${preview}${p.content.length > 200 ? '...' : ''}"`;
  });

  return `## User's Writing Taste (liked examples)\nThese are posts the user has marked as matching their desired style. Emulate this voice, structure, and energy level:\n\n${examples.join('\n\n')}`;
}

export function buildSystemPrompt(
  platform: Platform,
  tone: ToneProfile,
  nicheTags: string[],
  guardrails: Guardrails,
  feedbackCtx: FeedbackContext | null = null,
  likedPosts: LikedPost[] = []
): string {
  const sections = [
    PLATFORM_RULES[platform],
    buildToneSection(tone),
    buildNicheSection(nicheTags),
    buildGuardrailsSection(guardrails),
    buildFeedbackSection(feedbackCtx),
    buildLikedPostsSection(likedPosts, platform),
  ].filter(Boolean);

  return `${sections.join('\n\n')}\n\nYou must ONLY output the post content. No markdown, no JSON, no preamble, no explanation. Raw text only.`;
}

export function buildUserPrompt(rawContent: string, platform: Platform): string {
  return `Transform the following raw idea into a ${platform} post:\n\n"""${rawContent}"""`;
}

/**
 * Build a user prompt for a link dump — uses scraped article content
 * instead of just the raw URL, so the AI can write informed drafts.
 */
export function buildLinkUserPrompt(
  rawContent: string,    // original URL (fallback)
  article: { title: string; description: string; bodyText: string; siteName: string },
  reaction: string | null,       // user's optional reaction text
  platform: Platform,
): string {
  const parts: string[] = [];

  if (reaction) {
    parts.push(`User's reaction/angle: "${reaction}"`);
  }

  parts.push(`Source: ${article.siteName}`);
  parts.push(`Title: ${article.title}`);
  if (article.description) {
    parts.push(`Description: ${article.description}`);
  }
  parts.push(`Article content:\n"""${article.bodyText}"""`);

  return `Write a ${platform} post based on this article:\n\n${parts.join('\n\n')}`;
}

export function buildRefineUserPrompt(
  instruction: string,
  currentContent: string,
  platform: Platform
): string {
  return `Revise the following ${platform} draft based on this instruction: "${instruction}"\n\nOriginal draft:\n"""${currentContent}"""`;
}
