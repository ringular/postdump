// PostDump FIFO Scheduler Daemon
// Polls for due ScheduleSlots and posts them to platforms in FIFO order.

import { prisma } from '../db';

const POLL_INTERVAL_MS = 60_000; // every 60 seconds

let intervalHandle: ReturnType<typeof setInterval> | null = null;

// ─────────── API config ───────────

const LINKEDIN_POST_URL = 'https://api.linkedin.com/v2/ugcPosts';
const LINKEDIN_ME_URL = 'https://api.linkedin.com/v2/userinfo';
const X_TWEETS_URL = 'https://api.twitter.com/2/tweets';
const X_TOKEN_URL = 'https://api.twitter.com/2/oauth2/token';

// ─────────── Daemon lifecycle ───────────

export function startSchedulerDaemon(): void {
  if (intervalHandle) {
    console.warn('[scheduler] daemon already running');
    return;
  }

  console.log('[scheduler] daemon started (polling every 60s)');
  tick().catch((err) => console.error('[scheduler] initial tick error:', err));
  intervalHandle = setInterval(() => {
    tick().catch((err) => console.error('[scheduler] tick error:', err));
  }, POLL_INTERVAL_MS);
}

export function stopSchedulerDaemon(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
    console.log('[scheduler] daemon stopped');
  }
}

// ─────────── Main tick ───────────

async function tick(): Promise<void> {
  const now = new Date();

  const pausedUsers = await prisma.user.findMany({
    where: { isPaused: true },
    select: { id: true },
  });
  const pausedUserIds = new Set(pausedUsers.map((u) => u.id));

  const dueSlots = await prisma.scheduleSlot.findMany({
    where: {
      status: 'queued',
      scheduledAt: { lte: now },
      ...(pausedUserIds.size > 0 ? { userId: { notIn: Array.from(pausedUserIds) } } : {}),
    },
    include: { draft: true },
    orderBy: { scheduledAt: 'asc' },
    take: 10,
  });

  if (pausedUserIds.size > 0) {
    console.log(`[scheduler] ${pausedUserIds.size} user(s) paused — skipping their posts`);
  }

  if (dueSlots.length === 0) return;
  console.log(`[scheduler] found ${dueSlots.length} due slot(s)`);

  for (const slot of dueSlots) {
    try {
      await postToPlatform(slot.userId, slot.id, slot.draftId, slot.draft.content, slot.platform);

      await prisma.scheduleSlot.update({
        where: { id: slot.id },
        data: { status: 'posted', postedAt: new Date() },
      });

      await prisma.draftCard.update({
        where: { id: slot.draftId },
        data: { status: 'posted' },
      });

      console.log(
        `[scheduler] posted draft ${slot.draftId.slice(0, 8)} to ${slot.platform} (scheduled: ${slot.scheduledAt.toISOString()})`,
      );
    } catch (err: any) {
      console.error(`[scheduler] failed slot ${slot.id.slice(0, 8)}:`, err.message);

      await prisma.scheduleSlot.update({
        where: { id: slot.id },
        data: { status: 'failed' },
      });

      await prisma.draftCard.update({
        where: { id: slot.draftId },
        data: { status: 'failed' },
      });
    }
  }
}

// ─────────── Platform posting ───────────

/**
 * Post content to LinkedIn or X using stored OAuth tokens.
 * Refreshes expired tokens automatically.
 */
async function postToPlatform(
  userId: string,
  slotId: string,
  draftId: string,
  content: string,
  platform: string,
): Promise<void> {
  const account = await prisma.platformAccount.findUnique({
    where: { userId_provider: { userId, provider: platform } },
  });

  if (!account || !account.isConnected || !account.accessToken) {
    throw new Error(`No connected ${platform} account for user ${userId}`);
  }

  let token = account.accessToken;

  // Refresh if expired
  if (account.tokenExpiresAt && new Date(account.tokenExpiresAt) < new Date()) {
    if (!account.refreshToken) {
      throw new Error(`${platform} access token expired and no refresh token available`);
    }
    const newTokens = await refreshToken(platform, account.refreshToken);
    token = newTokens.access_token;

    await prisma.platformAccount.update({
      where: { id: account.id },
      data: {
        accessToken: newTokens.access_token,
        refreshToken: newTokens.refresh_token || account.refreshToken,
        tokenExpiresAt: newTokens.expires_in
          ? new Date(Date.now() + newTokens.expires_in * 1000)
          : null,
      },
    });
  }

  const preview = content.length > 80 ? content.slice(0, 80) + '...' : content;
  console.log(`[scheduler] posting to ${platform}: "${preview}"`);

  if (platform === 'linkedin') {
    await postToLinkedIn(token, content);
  } else if (platform === 'x') {
    await postToX(token, content);
  } else {
    throw new Error(`Unknown platform: ${platform}`);
  }
}

// ─────────── Token refresh ───────────

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

async function refreshToken(platform: string, refreshToken: string): Promise<TokenResponse> {
  const prefix = platform === 'linkedin' ? 'LINKEDIN' : 'X';
  const clientId = process.env[`${prefix}_CLIENT_ID`];
  const clientSecret = process.env[`${prefix}_CLIENT_SECRET`];

  if (!clientId || !clientSecret) {
    throw new Error(`${platform} OAuth credentials not configured`);
  }

  const params = new URLSearchParams();
  params.append('grant_type', 'refresh_token');
  params.append('refresh_token', refreshToken);
  params.append('client_id', clientId);
  params.append('client_secret', clientSecret);

  const tokenUrl =
    platform === 'linkedin'
      ? 'https://www.linkedin.com/oauth/v2/accessToken'
      : X_TOKEN_URL;

  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${platform} token refresh failed: ${errText.slice(0, 200)}`);
  }

  return res.json() as Promise<TokenResponse>;
}

// ─────────── LinkedIn posting ───────────

async function postToLinkedIn(accessToken: string, content: string): Promise<void> {
  const personUrn = await getLinkedInPersonUrn(accessToken);

  const body = JSON.stringify({
    author: `urn:li:person:${personUrn}`,
    lifecycleState: 'PUBLISHED',
    specificContent: {
      'com.linkedin.ugc.ShareContent': {
        shareCommentary: { text: content },
        shareMediaCategory: 'NONE',
      },
    },
    visibility: {
      'com.linkedin.member.Visibility': 'PUBLIC',
    },
  });

  const res = await fetch(LINKEDIN_POST_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LinkedIn post failed (${res.status}): ${errText.slice(0, 300)}`);
  }

  console.log('[scheduler] LinkedIn post published');
}

async function getLinkedInPersonUrn(accessToken: string): Promise<string> {
  const res = await fetch(LINKEDIN_ME_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`LinkedIn userinfo failed (${res.status})`);
  }

  const data = await res.json() as { sub: string };
  console.log(`[scheduler] LinkedIn person URN: ${data.sub}`);
  return data.sub;
}

// ─────────── X (Twitter) posting ───────────

async function postToX(accessToken: string, text: string): Promise<void> {
  const res = await fetch(X_TWEETS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`X post failed (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json() as { data: { id: string; text: string } };
  console.log(`[scheduler] X tweet published (id: ${data.data.id})`);
}
