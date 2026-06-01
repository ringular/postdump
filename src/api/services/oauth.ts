// PostDump — Real OAuth initiator for LinkedIn & X (Twitter)
// Called by userSlice.connectAccount when real credentials are configured.
// Uses expo-auth-session + expo-web-browser for the browser-based OAuth flow.

import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { config } from '@/config/env';

const API_BASE = config.apiUrl; // e.g. http://192.168.1.x:3001/api/v1

WebBrowser.maybeCompleteAuthSession();

/** Generate the correct redirect URI for the current environment.
 *  - Expo Go (development): https://auth.expo.io/@username/postdump/auth
 *  - Standalone/production: postdump://auth
 *
 *  This MUST match what WebBrowser.openAuthSessionAsync expects as its
 *  second parameter, and what the LinkedIn/X developer consoles have
 *  registered as valid redirect URIs.
 */
const REDIRECT_URI = makeRedirectUri({
  scheme: 'postdump',
  path: 'auth',
});

export interface OAuthResult {
  success: boolean;
  error?: string;
}

/**
 * Initiates the full OAuth 2.0 Authorization Code flow for a platform.
 *
 * 1. Fetches the auth URL from our backend (`GET /auth/url`)
 * 2. Opens the system browser for the user to authorize
 * 3. Catches the redirect back to the app via postdump://auth
 * 4. Sends the code to the backend (`POST /auth/:platform/callback`) for token exchange
 */
export async function initiateOAuth(
  platform: 'linkedin' | 'x',
  userId: string,
): Promise<OAuthResult> {
  try {
    // 1. Get the authorization URL from our backend
    const urlRes = await fetch(
      `${API_BASE}/auth/url?provider=${encodeURIComponent(platform)}&userId=${encodeURIComponent(userId)}&redirectUri=${encodeURIComponent(REDIRECT_URI)}`,
    );

    if (!urlRes.ok) {
      const err = await urlRes.json();
      // Map 501 (not configured) to a clean user-facing message
      if (urlRes.status === 501) {
        const prefix = platform === 'linkedin' ? 'LINKEDIN' : 'X';
        return {
          success: false,
          error: `${platform === 'linkedin' ? 'LinkedIn' : 'X'} OAuth needs API keys.\nAdd ${prefix}_CLIENT_ID and ${prefix}_CLIENT_SECRET to backend/.env`,
        };
      }
      return {
        success: false,
        error: err.detail || err.error || 'Failed to get authorization URL',
      };
    }

    const { url: authUrl } = await urlRes.json();
    if (!authUrl) {
      return { success: false, error: 'Backend returned empty auth URL' };
    }

    // 2. Open browser for authorization
    const result = await WebBrowser.openAuthSessionAsync(authUrl, REDIRECT_URI);

    if (result.type !== 'success') {
      return { success: false, error: 'Authorization cancelled or failed' };
    }

    // 3. Parse the authorization code from the redirect URL
    const redirectUrl = new URL(result.url);
    const code = redirectUrl.searchParams.get('code');

    if (!code) {
      return { success: false, error: 'No authorization code returned from provider' };
    }

    // 4. Exchange the code for tokens via our backend
    const cbRes = await fetch(`${API_BASE}/auth/${platform}/callback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, userId, redirectUri: REDIRECT_URI }),
    });

    if (!cbRes.ok) {
      const err = await cbRes.json();
      return {
        success: false,
        error: err.detail || err.error || 'Token exchange failed',
      };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'OAuth flow encountered an error' };
  }
}
