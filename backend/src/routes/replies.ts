import { Request, Response, Router } from 'express';
import { body, param } from 'express-validator';
import { prisma } from '../db';

const router = Router();

// ─────────── Discover posts ───────────

/* GET /discover — scan connected platforms for relevant posts, store them, generate reply drafts */
router.get('/discover', async (req: Request, res: Response): Promise<void> => {
  const userId = (req.query.userId as string) || '';
  if (!userId) {
    res.status(422).json({ error: 'Missing userId' });
    return;
  }

  const accounts = await prisma.platformAccount.findMany({
    where: { userId, isConnected: true },
  });

  if (accounts.length === 0) {
    res.status(400).json({ error: 'No connected platform accounts. Connect LinkedIn or X first.' });
    return;
  }

  const allDiscovered: any[] = [];

  for (const account of accounts) {
    if (!account.accessToken) continue;

    try {
      const posts = await discoverPosts(account.provider, account.accessToken, userId);

      // Store new posts in DB (deduplicate by source URL)
      for (const post of posts) {
        const postJson = JSON.stringify(post);
        const existing = await prisma.discoveredPost.findFirst({
          where: { userId, platform: account.provider, postData: postJson },
        });
        if (!existing) {
          const created = await prisma.discoveredPost.create({
            data: {
              userId,
              platform: account.provider,
              postData: postJson,
            },
          });
          allDiscovered.push({ ...created, postData: post });
        }
      }
    } catch (err: any) {
      console.error(`[replies] discover failed for ${account.provider}:`, err.message);
      // Continue to next platform
    }
  }

  // If nothing new discovered, return existing posts
  if (allDiscovered.length === 0) {
    const existing = await prisma.discoveredPost.findMany({
      where: { userId },
      orderBy: { discoveredAt: 'desc' },
      take: 20,
    });
    const parsed = existing.map((p) => ({ ...p, postData: JSON.parse(p.postData) }));
    res.json({ posts: parsed, source: 'cached' });
    return;
  }

  // Generate reply drafts for new posts
  const replyDrafts: any[] = [];
  try {
    const generated = await generateReplies(userId, allDiscovered);
    replyDrafts.push(...generated);
  } catch (err: any) {
    console.error('[replies] reply generation failed:', err.message);
  }

  res.json({
    posts: allDiscovered,
    replies: replyDrafts,
    source: 'fresh',
  });
});

// ─────────── Fetch reply drafts ───────────

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const userId = (req.query.userId as string) || '';
  if (!userId) {
    res.status(422).json({ error: 'Missing userId' });
    return;
  }
  const where: { userId: string; status?: string } = { userId };
  const statusParam = req.query.status as string | undefined;
  if (statusParam) where.status = statusParam;

  const replies = await prisma.replyDraft.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });
  res.json({
    replies: replies.map((r) => ({
      ...r,
      sourcePostAuthor: r.sourcePostAuthor ? JSON.parse(r.sourcePostAuthor) : null,
    })),
  });
});

// ─────────── Approve / reject / refine a reply ───────────

router.patch('/:id', [
  param('id').notEmpty(),
  body('status').isIn(['draft', 'approved', 'rejected', 'scheduled', 'posted']),
], async (req: Request, res: Response): Promise<void> => {
  const { status, reason, text, instruction } = req.body;
  const replyId = req.params.id as string;

  const existing = await prisma.replyDraft.findUnique({ where: { id: replyId } });
  if (!existing) {
    res.status(404).json({ error: 'Reply not found' });
    return;
  }

  let replyContent = existing.replyContent;
  let feedback = reason ? JSON.stringify({ reason, text }) : null;

  // If refining with instruction, regenerate via AI
  if ((status === 'draft' || status === 'refining') && instruction) {
    try {
      replyContent = await regenerateReply(
        existing.sourcePlatform,
        existing.sourcePostContent,
        existing.replyContent,
        instruction,
        existing.userId,
      );
      // Merge refine instruction into feedback for record-keeping
      const existingFeedback = existing.feedback ? JSON.parse(existing.feedback as string) : {};
      feedback = JSON.stringify({ ...existingFeedback, refineInstruction: instruction });
    } catch (err: any) {
      console.error('[replies] Regeneration failed:', err.message);
      // Fall through — don't block the status update, user sees old text
    }
  }

  const reply = await prisma.replyDraft.update({
    where: { id: replyId },
    data: {
      status,
      replyContent,
      feedback,
    },
  });

  res.json({ reply });
});

// ─────────── Platform discovery ───────────

interface SourcePost {
  author: { name: string; handle: string; avatarUrl?: string };
  content: string;
  engagement: { likes: number; comments: number; shares: number };
  url: string;
  postedAt: string;
}

async function discoverPosts(
  platform: string,
  accessToken: string,
  userId: string,
): Promise<SourcePost[]> {
  if (platform === 'x') return discoverXPosts(accessToken, userId);
  // LinkedIn's standard API doesn't expose the network feed.
  // We fall back to the user's own recent shares as a lightweight signal.
  if (platform === 'linkedin') return discoverLinkedInOwnPosts(accessToken);
  return [];
}

// ─── X (Twitter) discovery: keyword search + timeline ───

async function discoverXPosts(accessToken: string, userId: string): Promise<SourcePost[]> {
  const posts: SourcePost[] = [];

  // 1. Get user's info
  const meRes = await fetch('https://api.twitter.com/2/users/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!meRes.ok) throw new Error(`X users/me failed (${meRes.status})`);
  const me = await meRes.json() as { data: { id: string; username: string } };
  const myId = me.data.id;

  // 2. Fetch following timeline
  try {
    const timelineUrl = `https://api.twitter.com/2/users/${myId}/timelines/reverse_chronological?max_results=10&tweet.fields=created_at,public_metrics,author_id&expansions=author_id&user.fields=username,name,profile_image_url`;
    const tlRes = await fetch(timelineUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (tlRes.ok) {
      const tl = await tlRes.json() as {
        data?: Array<{
          id: string;
          text: string;
          created_at: string;
          author_id: string;
          public_metrics?: { like_count: number; reply_count: number; retweet_count: number };
        }>;
        includes?: {
          users?: Array<{
            id: string;
            name: string;
            username: string;
            profile_image_url?: string;
          }>;
        };
      };

      const userMap = new Map(
        (tl.includes?.users || []).map((u) => [u.id, u]),
      );

      for (const t of tl.data || []) {
        const author = userMap.get(t.author_id);
        posts.push({
          author: {
            name: author?.name || t.author_id,
            handle: author?.username || t.author_id,
            avatarUrl: author?.profile_image_url,
          },
          content: t.text,
          engagement: {
            likes: t.public_metrics?.like_count || 0,
            comments: t.public_metrics?.reply_count || 0,
            shares: t.public_metrics?.retweet_count || 0,
          },
          url: `https://x.com/${author?.username || 'i'}/status/${t.id}`,
          postedAt: t.created_at,
        });
      }
    }
  } catch (err: any) {
    console.error('[replies] X timeline fetch failed:', err.message);
  }

  // 3. Keyword search — use user's niche tags if available
  try {
    const profile = await prisma.toneProfile.findUnique({
      where: { userId_platform: { userId, platform: 'x' } },
    });
    const profileData = profile ? JSON.parse(profile.profileData) : {};
    const tags = profileData.nicheTags || profileData.niche || [];
    const queries = tags.length > 0 ? tags.slice(0, 3) : ['tech', 'AI', 'startup'];

    for (const query of queries) {
      try {
        const searchUrl = `https://api.twitter.com/2/tweets/search/recent?query=${encodeURIComponent(query as string)}&max_results=5&tweet.fields=created_at,public_metrics,author_id&expansions=author_id&user.fields=username,name,profile_image_url`;
        const sRes = await fetch(searchUrl, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!sRes.ok) continue;

        const s = await sRes.json() as {
          data?: Array<{
            id: string;
            text: string;
            created_at: string;
            author_id: string;
            public_metrics?: { like_count: number; reply_count: number; retweet_count: number };
          }>;
          includes?: {
            users?: Array<{
              id: string;
              name: string;
              username: string;
              profile_image_url?: string;
            }>;
          };
        };

        const userMap = new Map((s.includes?.users || []).map((u) => [u.id, u]));

        for (const t of s.data || []) {
          const author = userMap.get(t.author_id);
          // Skip the user's own tweets
          if (t.author_id === myId) continue;

          posts.push({
            author: {
              name: author?.name || t.author_id,
              handle: author?.username || t.author_id,
              avatarUrl: author?.profile_image_url,
            },
            content: t.text,
            engagement: {
              likes: t.public_metrics?.like_count || 0,
              comments: t.public_metrics?.reply_count || 0,
              shares: t.public_metrics?.retweet_count || 0,
            },
            url: `https://x.com/${author?.username || 'i'}/status/${t.id}`,
            postedAt: t.created_at,
          });
        }
      } catch (err: any) {
        console.error(`[replies] X search "${query}" failed:`, err.message);
      }
    }
  } catch (err: any) {
    console.error('[replies] X keyword search failed:', err.message);
  }

  // Deduplicate by URL
  const seen = new Set<string>();
  return posts.filter((p) => {
    if (seen.has(p.url)) return false;
    seen.add(p.url);
    return true;
  });
}

// ─── LinkedIn: own recent shares (network feed not available in standard API) ───

async function discoverLinkedInOwnPosts(accessToken: string): Promise<SourcePost[]> {
  const userRes = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!userRes.ok) throw new Error(`LinkedIn userinfo failed (${userRes.status})`);

  const userInfo = await userRes.json() as { sub: string; name: string };
  const personUrn = `urn:li:person:${userInfo.sub}`;

  const sharesUrl = `https://api.linkedin.com/v2/shares?q=owners&owners=${encodeURIComponent(personUrn)}&count=10&sortBy=CREATED`;
  const sharesRes = await fetch(sharesUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Restli-Protocol-Version': '2.0.0',
    },
  });

  if (!sharesRes.ok) return [];

  const data = await sharesRes.json() as {
    elements?: Array<{
      id?: string;
      created?: { time: number };
      text?: { text: string };
    }>;
  };

  const elements = data.elements || [];
  return elements.map((el) => ({
    author: { name: userInfo.name || 'You', handle: userInfo.sub },
    content: el.text?.text || '',
    engagement: { likes: 0, comments: 0, shares: 0 },
    url: el.id ? `https://www.linkedin.com/feed/update/${el.id}` : '',
    postedAt: el.created ? new Date(el.created.time).toISOString() : '',
  }));
}

// ─────────── AI reply generation ───────────

async function generateReplies(
  userId: string,
  discovered: Array<{ id: string; platform: string; postData: any }>,
): Promise<any[]> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.warn('[replies] OPENROUTER_API_KEY not set — skipping reply generation');
    return [];
  }

  // Get user's tone profile
  const profiles = await prisma.toneProfile.findMany({ where: { userId } });
  const profileMap = new Map(profiles.map((p) => [p.platform, p]));

  const generated: any[] = [];

  for (const d of discovered) {
    const post = d.postData;
    const profile = profileMap.get(d.platform);
    const toneData = profile ? JSON.parse(profile.profileData) : {};

    const platformHint =
      d.platform === 'x'
        ? 'Keep it concise (under 280 chars).'
        : 'Professional tone, 2-3 paragraphs.';

    const toneHint = toneData.style
      ? `Match this tone: ${toneData.style}.`
      : 'Use a thoughtful, engaging voice.';

    const prompt = `You are a social media assistant. Write a reply to this ${d.platform} post.

Original post by ${post.author?.name || 'someone'}:
"${post.content}"

${platformHint}
${toneHint}

Return ONLY the reply text, nothing else. Do NOT include quotes or attributions.`;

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
          temperature: 0.7,
        }),
      });

      if (!res.ok) {
        console.error(`[replies] AI generation failed for post ${d.id}: ${res.status}`);
        continue;
      }

      const completion = await res.json() as {
        choices: Array<{ message: { content: string } }>;
      };

      const replyText = completion.choices[0].message.content.trim();

      const reply = await prisma.replyDraft.create({
        data: {
          userId,
          sourcePostId: d.id,
          sourcePlatform: d.platform,
          sourcePostContent: post.content,
          sourcePostAuthor: JSON.stringify(post.author),
          replyContent: replyText,
          status: 'draft',
        },
      });

      generated.push(reply);
    } catch (err: any) {
      console.error(`[replies] generation error for post ${d.id}:`, err.message);
    }
  }

  return generated;
}

// ─────────── AI reply regeneration (refine flow) ───────────

async function regenerateReply(
  platform: string,
  sourcePostContent: string,
  currentReply: string,
  instruction: string,
  userId: string,
): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.warn('[replies] OPENROUTER_API_KEY not set — skipping regeneration');
    return currentReply;
  }

  // Get user's tone profile
  const profile = await prisma.toneProfile.findUnique({
    where: { userId_platform: { userId, platform } },
  });
  const toneData = profile ? JSON.parse(profile.profileData) : {};

  const platformHint =
    platform === 'x'
      ? 'Keep it concise (under 280 chars).'
      : 'Professional tone, 2-3 paragraphs.';

  const toneHint = toneData.style
    ? `Match this tone: ${toneData.style}.`
    : 'Use a thoughtful, engaging voice.';

  const prompt = `You are a social media assistant. Revise this reply based on the user's instruction.

Original post being replied to:
"${sourcePostContent}"

Current draft reply:
"${currentReply}"

User's refinement instruction: "${instruction}"

${platformHint}
${toneHint}

Return ONLY the revised reply text, nothing else. Do NOT include quotes or attributions.`;

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenRouter returned ${res.status}`);
  }

  const completion = await res.json() as {
    choices: Array<{ message: { content: string } }>;
  };

  return completion.choices[0].message.content.trim();
}

export default router;
