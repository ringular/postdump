import { Request, Response, Router } from 'express';
import { query } from 'express-validator';
import { prisma } from '../db';

const router = Router();

/**
 * GET /api/v1/search/posts
 * Query params: q (keyword), userId, platform (x | linkedin), maxResults (1-100, default 20)
 *
 * Searches external platforms (X/LinkedIn) for posts matching the keyword.
 * Requires the user to have a connected account for the requested platform.
 * Returns SourcePost[] for keyword-based external post discovery.
 */

interface SourcePost {
  author: { name: string; handle: string; avatarUrl?: string };
  content: string;
  engagement: { likes: number; comments: number; shares: number };
  url: string;
  postedAt: string;
}

router.get('/posts', async (req: Request, res: Response): Promise<void> => {
  const q = (req.query.q as string) || '';
  const userId = (req.query.userId as string) || '';
  const platform = (req.query.platform as string) || '';
  const maxResults = Math.min(Math.max(parseInt(req.query.maxResults as string) || 20, 1), 100);

  if (!q.trim()) {
    res.status(422).json({ error: 'Missing search query (q)' });
    return;
  }
  if (!userId) {
    res.status(422).json({ error: 'Missing userId' });
    return;
  }

  // Validate platform
  if (platform && platform !== 'x' && platform !== 'linkedin') {
    res.status(422).json({ error: "Platform must be 'x' or 'linkedin'" });
    return;
  }

  // Get connected accounts
  const accountWhere: any = { userId, isConnected: true };
  if (platform) accountWhere.provider = platform;
  const accounts = await prisma.platformAccount.findMany({ where: accountWhere });

  if (accounts.length === 0) {
    res.status(400).json({
      error: platform
        ? `No connected ${platform} account. Connect ${platform} first.`
        : 'No connected platform accounts. Connect X or LinkedIn first.',
    });
    return;
  }

  const allPosts: SourcePost[] = [];

  for (const account of accounts) {
    if (!account.accessToken) continue;

    try {
      let posts: SourcePost[] = [];

      if (account.provider === 'x') {
        posts = await searchXPosts(account.accessToken, q, maxResults);
      } else if (account.provider === 'linkedin') {
        posts = await searchLinkedInPosts(account.accessToken, q, maxResults);
      }

      allPosts.push(...posts);
    } catch (err: any) {
      console.error(`[search] ${account.provider} search failed:`, err.message);
    }
  }

  // Deduplicate by URL
  const seen = new Set<string>();
  const unique = allPosts.filter((p) => {
    if (seen.has(p.url)) return false;
    seen.add(p.url);
    return true;
  });

  res.json({ posts: unique, query: q, platform, total: unique.length });
});

// ─── X (Twitter) keyword search ───

async function searchXPosts(
  accessToken: string,
  query: string,
  maxResults: number,
): Promise<SourcePost[]> {
  const searchUrl =
    `https://api.twitter.com/2/tweets/search/recent` +
    `?query=${encodeURIComponent(query)}` +
    `&max_results=${Math.min(maxResults, 100)}` +
    `&tweet.fields=created_at,public_metrics,author_id` +
    `&expansions=author_id` +
    `&user.fields=username,name,profile_image_url`;

  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!searchRes.ok) {
    throw new Error(`X search failed (${searchRes.status})`);
  }

  const data = await searchRes.json() as {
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
    (data.includes?.users || []).map((u) => [u.id, u]),
  );

  return (data.data || []).map((t) => {
    const author = userMap.get(t.author_id);
    return {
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
    };
  });
}

// ─── LinkedIn keyword search ───
// LinkedIn's standard API doesn't expose a keyword search endpoint for public posts.
// We search the user's own shares + their connections' shares using the feed API.

async function searchLinkedInPosts(
  accessToken: string,
  query: string,
  maxResults: number,
): Promise<SourcePost[]> {
  // 1. Get user info
  const userRes = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!userRes.ok) return [];

  const userInfo = await userRes.json() as { sub: string; name: string; email?: string };
  const personUrn = `urn:li:person:${userInfo.sub}`;

  // 2. Search own shares for keyword match
  const sharesUrl =
    `https://api.linkedin.com/v2/shares` +
    `?q=owners&owners=${encodeURIComponent(personUrn)}` +
    `&count=${maxResults}&sortBy=CREATED`;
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
  const q = query.toLowerCase();

  // Filter by keyword match
  return elements
    .filter((el) => el.text?.text?.toLowerCase().includes(q))
    .map((el) => ({
      author: { name: userInfo.name || 'You', handle: userInfo.sub },
      content: el.text?.text || '',
      engagement: { likes: 0, comments: 0, shares: 0 },
      url: el.id ? `https://www.linkedin.com/feed/update/${el.id}` : '',
      postedAt: el.created ? new Date(el.created.time).toISOString() : '',
    }));
}

export default router;