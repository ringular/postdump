// PostDump OAuth routes — LinkedIn & X (Twitter) platform connections
// OAuth 2.0 Authorization Code Flow with optional PKCE (X requires it)

import { Request, Response, Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import { prisma } from '../db';

const router = Router();

// ─── Helpers ───

function validate(req: Request, res: Response, next: () => void) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ error: 'Validation failed', details: errors.array() });
    return;
  }
  next();
}

/** Map platform to its env-var credentials */
function getCredentials(platform: string): {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authUrl: string;
  tokenUrl: string;
} | null {
  const prefix = platform === 'linkedin' ? 'LINKEDIN' : 'X';

  const clientId = process.env[`${prefix}_CLIENT_ID`];
  const clientSecret = process.env[`${prefix}_CLIENT_SECRET`];

  if (!clientId || !clientSecret) return null;

  // The scheme postdump:// is registered as a custom URL scheme in the
  // Expo app config. The backend redirect URI is only used for the
  // server-side token exchange — the mobile app redirects to its own
  // scheme and sends the code to this endpoint.
  const apiBase = process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3001}`;
  const redirectUri = `${apiBase}/api/v1/auth/${platform}/callback`;

  if (platform === 'linkedin') {
    return {
      clientId,
      clientSecret,
      redirectUri,
      authUrl: 'https://www.linkedin.com/oauth/v2/authorization',
      tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
    };
  }

  // X (Twitter) OAuth 2.0
  return {
    clientId,
    clientSecret,
    redirectUri,
    authUrl: 'https://twitter.com/i/oauth2/authorize',
    tokenUrl: 'https://api.twitter.com/2/oauth2/token',
  };
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

// ─── Routes ───

// ── Static routes (must be before /:platform wildcard) ──

/* GET /auth/configured — Check which platforms have API keys configured */
router.get('/configured', (_req: Request, res: Response): void => {
  const linkedin = !!(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET);
  const x = !!(process.env.X_CLIENT_ID && process.env.X_CLIENT_SECRET);
  res.json({ linkedin, x });
});

/* GET /auth/status — Aggregated auth status for all platforms */
router.get('/status', async (req: Request, res: Response): Promise<void> => {
  const userId = (req.query.userId as string) || '';
  if (!userId) {
    res.status(422).json({ error: 'Missing userId query param' });
    return;
  }
  const accounts = await prisma.platformAccount.findMany({
    where: { userId },
    select: { provider: true, isConnected: true, lastSyncedAt: true },
  });
  const status: Record<string, boolean> = {};
  for (const a of accounts) status[a.provider] = a.isConnected;
  res.json({
    status,
    accounts: accounts.map((a) => ({
      provider: a.provider,
      isConnected: a.isConnected,
      lastSyncedAt: a.lastSyncedAt?.toISOString(),
    })),
  });
});

/* POST /auth/disconnect — Disconnect a platform (frontend uses POST) */
router.post('/disconnect', [
  body('userId').isString(),
  body('provider').isIn(['linkedin', 'x']),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const { userId, provider } = req.body;
  await prisma.platformAccount.upsert({
    where: { userId_provider: { userId, provider } },
    update: { isConnected: false, accessToken: null, refreshToken: null },
    create: { userId, provider, isConnected: false },
  });
  res.json({ success: true, connected: false });
});

/* GET /auth/url — Get OAuth authorization URL (query params: provider, userId) */
router.get('/url', async (req: Request, res: Response): Promise<void> => {
  const provider = req.query.provider as string;
  const userId = req.query.userId as string;

  if (!provider || !['linkedin', 'x'].includes(provider)) {
    res.status(422).json({ error: 'Invalid provider. Use "linkedin" or "x".' });
    return;
  }
  if (!userId) {
    res.status(422).json({ error: 'Missing userId query param' });
    return;
  }

  // Mobile apps redirect the user back via the app's custom scheme.
  // For the browser-based flow the auth URL must redirect to the app,
  // not the backend. The app then sends the code here for token exchange.
  const redirectUri = (req.query.redirectUri as string) || 'postdump://auth';

  const creds = getCredentials(provider);
  if (!creds) {
    res.status(501).json({
      error: `${provider} OAuth not configured`,
      detail: `Set ${provider.toUpperCase()}_CLIENT_ID and ${provider.toUpperCase()}_CLIENT_SECRET env vars`,
    });
    return;
  }

  let scope: string;
  let authUrl: string;

  if (provider === 'linkedin') {
    scope = 'openid profile email w_member_social';
    authUrl =
      `${creds.authUrl}?response_type=code` +
      `&client_id=${encodeURIComponent(creds.clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${encodeURIComponent(scope)}` +
      `&state=${encodeURIComponent(userId)}`;
  } else {
    scope = 'tweet.read tweet.write users.read offline.access';
    authUrl =
      `${creds.authUrl}?response_type=code` +
      `&client_id=${encodeURIComponent(creds.clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${encodeURIComponent(scope)}` +
      `&state=${encodeURIComponent(userId)}`;
  }

  res.json({ url: authUrl, state: userId });
});

// ── Platform-scoped routes (dynamic /:platform) ──

/* GET /auth/:platform — Start OAuth flow (returns auth URL + PKCE challenge for X) */
router.get('/:platform', [
  param('platform').isIn(['linkedin', 'x']),
  body('userId').isString(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const platform = req.params.platform as string;
  const { userId } = req.body;

  // Also accept redirectUri override for mobile flow
  const redirectUri = (req.body as any).redirectUri || 'postdump://auth';

  const creds = getCredentials(platform);
  if (!creds) {
    res.status(501).json({
      error: `${platform} OAuth not configured`,
      detail: `Set ${platform.toUpperCase()}_CLIENT_ID and ${platform.toUpperCase()}_CLIENT_SECRET env vars`,
    });
    return;
  }

  // Build authorization URL
  let scope: string;
  let url: string;

  if (platform === 'linkedin') {
    scope = 'openid profile email w_member_social';
    url =
      `${creds.authUrl}?response_type=code` +
      `&client_id=${encodeURIComponent(creds.clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${encodeURIComponent(scope)}` +
      `&state=${encodeURIComponent(userId)}`;
  } else {
    // X requires PKCE (code_challenge)
    scope = 'tweet.read%20tweet.write%20users.read%20offline.access';
    // For X, the mobile app handles PKCE — here we return the base URL
    url =
      `${creds.authUrl}?response_type=code` +
      `&client_id=${encodeURIComponent(creds.clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${scope}` +
      `&state=${encodeURIComponent(userId)}`;
  }

  res.json({
    success: true,
    authUrl: url,
    platform,
  });
});

/* POST /auth/:platform/callback — Exchange auth code for tokens */
router.post('/:platform/callback', [
  param('platform').isIn(['linkedin', 'x']),
  body('code').isString(),
  body('userId').isString(),
  body('codeVerifier').optional().isString(), // X PKCE
  body('redirectUri').optional().isString(),  // must match the auth URL's redirect_uri
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const platform = req.params.platform as string;
  const { code, userId, codeVerifier, redirectUri: bodyRedirectUri } = req.body;

  const creds = getCredentials(platform);
  if (!creds) {
    res.status(501).json({
      error: `${platform} OAuth not configured`,
    });
    return;
  }

  // Use the redirect URI that was actually used in the auth URL.
  // Mobile apps use postdump://auth; web uses the server callback URL.
  const effectiveRedirectUri = bodyRedirectUri || 'postdump://auth';

  try {
    // Exchange code for tokens
    const params = new URLSearchParams();
    params.append('grant_type', 'authorization_code');
    params.append('code', code);
    params.append('redirect_uri', effectiveRedirectUri);
    params.append('client_id', creds.clientId);

    if (platform === 'x') {
      // X requires client_secret in the token exchange + PKCE
      params.append('client_secret', creds.clientSecret);
      if (codeVerifier) {
        params.append('code_verifier', codeVerifier);
      }
    } else {
      // LinkedIn uses client_secret too
      params.append('client_secret', creds.clientSecret);
    }

    const tokenResponse = await fetch(creds.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      console.error(`[auth] ${platform} token exchange failed:`, errText);
      res.status(400).json({
        error: `${platform} token exchange failed`,
        detail: errText.slice(0, 200),
      });
      return;
    }

    const tokens = await tokenResponse.json() as TokenResponse;

    // Store in PlatformAccount (upsert in case of reconnect)
    const expiresAt = tokens.expires_in
      ? new Date(Date.now() + tokens.expires_in * 1000)
      : null;

    await prisma.platformAccount.upsert({
      where: { userId_provider: { userId, provider: platform } },
      update: {
        isConnected: true,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || null,
        tokenExpiresAt: expiresAt,
        lastSyncedAt: new Date(),
      },
      create: {
        userId,
        provider: platform,
        isConnected: true,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || null,
        tokenExpiresAt: expiresAt,
        lastSyncedAt: new Date(),
      },
    });

    res.json({
      success: true,
      platform,
      connected: true,
      expiresAt: expiresAt?.toISOString() || null,
    });
  } catch (err: any) {
    console.error(`[auth] ${platform} callback error:`, err);
    res.status(500).json({ error: err.message || 'OAuth callback failed' });
  }
});

/* GET /auth/:platform/status — Check connection status */
router.get('/:platform/status', [
  param('platform').isIn(['linkedin', 'x']),
], async (req: Request, res: Response): Promise<void> => {
  const platform = req.params.platform as string;
  const userId = (req.query.userId as string) || '';

  if (!userId) {
    res.status(422).json({ error: 'Missing userId query param' });
    return;
  }

  const account = await prisma.platformAccount.findUnique({
    where: { userId_provider: { userId, provider: platform } },
  });

  res.json({
    connected: account?.isConnected || false,
    expiresAt: account?.tokenExpiresAt?.toISOString() || null,
    lastSyncedAt: account?.lastSyncedAt?.toISOString() || null,
  });
});

/* DELETE /auth/:platform — Disconnect platform */
router.delete('/:platform', [
  param('platform').isIn(['linkedin', 'x']),
  body('userId').isString(),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  const platform = req.params.platform as string;
  const { userId } = req.body;

  await prisma.platformAccount.upsert({
    where: { userId_provider: { userId, provider: platform } },
    update: { isConnected: false, accessToken: null, refreshToken: null },
    create: {
      userId,
      provider: platform,
      isConnected: false,
    },
  });

  res.json({ success: true, connected: false });
});

export default router;
