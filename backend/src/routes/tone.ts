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

/* ─── Get tone profiles for user ─── */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const userId = (req.query.userId as string) || '';
  if (!userId) {
    res.status(422).json({ error: 'Missing userId' });
    return;
  }

  const profiles = await prisma.toneProfile.findMany({ where: { userId } });
  res.json({ profiles: profiles.map((p) => ({ ...p, profileData: JSON.parse(p.profileData) })) });
});

/* ─── Upsert tone profile ─── */
router.put('/', [
  body('userId').isString(),
  body('platform').isIn(['linkedin', 'x']),
  body('profileData').isObject(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { userId, platform, profileData } = req.body;

  await prisma.user.upsert({ where: { id: userId }, update: {}, create: { id: userId } });

  const profile = await prisma.toneProfile.upsert({
    where: { userId_platform: { userId, platform } },
    update: {
      profileData: JSON.stringify(profileData),
      lastUpdated: new Date(),
    },
    create: {
      userId,
      platform,
      profileData: JSON.stringify(profileData),
    },
  });

  res.json({ profile: { ...profile, profileData: JSON.parse(profile.profileData) } });
});

/* ─── Trigger re-analysis — fetch last 50 posts + AI pattern extraction ─── */
router.post('/analyze', [
  body('userId').isString(),
  body('platform').isIn(['linkedin', 'x']),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { userId, platform } = req.body;

  try {
    // Get OAuth token
    const account = await prisma.platformAccount.findUnique({
      where: { userId_provider: { userId, provider: platform } },
    });

    if (!account || !account.isConnected || !account.accessToken) {
      res.status(400).json({ error: `No connected ${platform} account. Connect via Settings first.` });
      return;
    }

    // Fetch last 50 posts
    const posts = await fetchRecentPosts(platform, account.accessToken);
    if (posts.length === 0) {
      res.json({ analyzed: false, message: `No recent posts found on ${platform}` });
      return;
    }

    // AI analysis via OpenRouter
    const analysis = await analyzePostsWithAI(platform, posts);

    // Merge into existing profile
    const existingProfile = await prisma.toneProfile.findUnique({
      where: { userId_platform: { userId, platform } },
    });

    const existingData = existingProfile ? JSON.parse(existingProfile.profileData) : {};
    const mergedData = {
      ...existingData,
      ingestedAnalysis: {
        postCount: posts.length,
        analyzedAt: new Date().toISOString(),
        patterns: analysis,
      },
    };

    const updated = await prisma.toneProfile.upsert({
      where: { userId_platform: { userId, platform } },
      update: {
        profileData: JSON.stringify(mergedData),
        lastUpdated: new Date(),
      },
      create: {
        userId,
        platform,
        profileData: JSON.stringify(mergedData),
      },
    });

    res.json({
      analyzed: true,
      postCount: posts.length,
      profile: { ...updated, profileData: mergedData },
    });
  } catch (err: any) {
    console.error(`[tone analyze] error for ${platform}:`, err.message);
    res.status(500).json({ error: err.message || 'Analysis failed' });
  }
});

// ─────────── Platform fetchers ───────────

interface PlatformPost {
  text: string;
  createdAt: string;
  url?: string;
  engagement?: { likes: number; comments: number; shares: number };
}

async function fetchRecentPosts(platform: string, accessToken: string): Promise<PlatformPost[]> {
  if (platform === 'linkedin') {
    return fetchLinkedInPosts(accessToken);
  }
  return fetchXPosts(accessToken);
}

async function fetchLinkedInPosts(accessToken: string): Promise<PlatformPost[]> {
  // LinkedIn Share API: GET /v2/shares?q=owners&owners=urn:li:person:{ID}
  // First, get the person URN
  const userRes = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!userRes.ok) throw new Error(`LinkedIn userinfo failed (${userRes.status})`);

  const userInfo = await userRes.json() as { sub: string };
  const personUrn = `urn:li:person:${userInfo.sub}`;

  const sharesUrl = `https://api.linkedin.com/v2/shares?q=owners&owners=${encodeURIComponent(personUrn)}&count=50&sortBy=CREATED`;
  const sharesRes = await fetch(sharesUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Restli-Protocol-Version': '2.0.0',
    },
  });

  if (!sharesRes.ok) {
    throw new Error(`LinkedIn shares fetch failed (${sharesRes.status})`);
  }

  const data = await sharesRes.json() as { elements?: Array<{
    id?: string;
    created?: { time: number };
    text?: { text: string };
    commentary?: string;
    content?: Array<{ title?: string; description?: string }>;
  }> };

  const elements = data.elements || [];
  return elements.map((el) => ({
    text: el.text?.text || el.commentary || '',
    createdAt: el.created ? new Date(el.created.time).toISOString() : '',
    url: el.id
      ? `https://www.linkedin.com/feed/update/${el.id}`
      : undefined,
  }));
}

async function fetchXPosts(accessToken: string): Promise<PlatformPost[]> {
  // Get authenticated user's ID
  const meRes = await fetch('https://api.twitter.com/2/users/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!meRes.ok) throw new Error(`X users/me failed (${meRes.status})`);

  const meData = await meRes.json() as { data: { id: string; username: string } };
  const userId = meData.data.id;

  // Fetch tweets
  const tweetsUrl = `https://api.twitter.com/2/users/${userId}/tweets?max_results=50&tweet.fields=created_at,public_metrics&exclude=retweets,replies`;
  const tweetsRes = await fetch(tweetsUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!tweetsRes.ok) {
    throw new Error(`X tweets fetch failed (${tweetsRes.status})`);
  }

  const tweetsData = await tweetsRes.json() as {
    data?: Array<{
      id: string;
      text: string;
      created_at: string;
      public_metrics?: { like_count: number; reply_count: number; retweet_count: number };
    }>;
  };

  const tweets = tweetsData.data || [];
  return tweets.map((t) => ({
    text: t.text,
    createdAt: t.created_at,
    url: `https://x.com/${meData.data.username}/status/${t.id}`,
    engagement: t.public_metrics
      ? { likes: t.public_metrics.like_count, comments: t.public_metrics.reply_count, shares: t.public_metrics.retweet_count }
      : undefined,
  }));
}

// ─────────── AI analysis ───────────

interface TonePatterns {
  sentenceLength: string;
  hookStyle: string;
  ctaStyle: string;
  emojiUsage: string;
  formatting: string;
  toneDescriptors: string[];
  commonTopics: string[];
}

async function analyzePostsWithAI(platform: string, posts: PlatformPost[]): Promise<TonePatterns> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.warn('[tone] OPENROUTER_API_KEY not set — returning basic stats');
    return basicStats(posts);
  }

  const sample = posts
    .slice(0, 30)
    .map((p, i) => `[${i + 1}] ${p.text}`)
    .join('\n\n');

  const prompt = `Analyze these ${posts.length} ${platform} posts from a single user. Extract writing patterns in JSON.

Return ONLY a JSON object with these keys:
- sentenceLength: "short & punchy" | "moderate" | "long & detailed" | "varied"
- hookStyle: how they open posts (attention-grab, question, bold statement, storytelling, etc.)
- ctaStyle: how they end posts (question, call-to-action, link, none, etc.)  
- emojiUsage: "none" | "light" | "moderate" | "heavy"
- formatting: "paragraphs" | "bullet-points" | "mixed" | "minimal"
- toneDescriptors: array of 3-5 adjectives (e.g. ["authoritative","warm","data-driven"])
- commonTopics: array of 3-5 recurring themes

Here are the posts:

${sample}`;

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        response_format: { type: 'json_object' },
      }),
    });

    if (!res.ok) throw new Error(`OpenRouter error: ${res.status}`);

    const completion = await res.json() as {
      choices: Array<{ message: { content: string } }>;
    };

    const parsed = JSON.parse(completion.choices[0].message.content);
    return parsed as TonePatterns;
  } catch (err: any) {
    console.error('[tone] AI analysis failed, falling back to basic stats:', err.message);
    return basicStats(posts);
  }
}

function basicStats(posts: PlatformPost[]): TonePatterns {
  const avgLen = posts.reduce((sum, p) => sum + p.text.length, 0) / Math.max(posts.length, 1);
  const emojiCount = posts.filter((p) =>
    ['😀','😂','🔥','❤️','👍','🙏','✨','🎉','💡','🤔','👀','💪','🚀','📈','💯','🎯','⚡','🧠','🎨','🌟','💬','📢','🔗','📌','👋','💼','🎓','🏆','🤝','💎','🛠️','📊','🗣️','✍️','💭','🔄','⚠️','✅','❌','🎭','🌍','📝','🕒','💸','🔑','🥇','🧲'].some((e) => p.text.includes(e)),
  ).length;

  return {
    sentenceLength: avgLen > 400 ? 'long & detailed' : avgLen > 150 ? 'moderate' : 'short & punchy',
    hookStyle: 'varied',
    ctaStyle: 'none',
    emojiUsage: emojiCount > posts.length * 0.5 ? 'heavy' : emojiCount > posts.length * 0.2 ? 'moderate' : emojiCount > 0 ? 'light' : 'none',
    formatting: 'paragraphs',
    toneDescriptors: ['auto-detected (basic)'],
    commonTopics: [`${posts.length} posts analyzed`],
  };
}

export default router;
