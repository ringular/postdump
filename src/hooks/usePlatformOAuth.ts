// PostDump — OAuth hook for connecting LinkedIn & X (Twitter)
// Uses expo-auth-session + expo-web-browser for the browser-based OAuth flow.

import { useState, useCallback, useEffect } from 'react';
import {
  useAuthRequest,
  makeRedirectUri,
  ResponseType,
  exchangeCodeAsync,
  AccessTokenRequestConfig,
} from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { config } from '@/config/env';

const API_BASE = config.apiUrl; // e.g. http://192.168.1.x:3001/api/v1
WebBrowser.maybeCompleteAuthSession();

type Platform = 'linkedin' | 'x';

interface AuthState {
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
}

const LINKEDIN_DISCOVERY = {
  authorizationEndpoint: 'https://www.linkedin.com/oauth/v2/authorization',
  tokenEndpoint: 'https://www.linkedin.com/oauth/v2/accessToken',
};

const X_DISCOVERY = {
  authorizationEndpoint: 'https://twitter.com/i/oauth2/authorize',
  tokenEndpoint: 'https://api.twitter.com/2/oauth2/token',
};

// Register your custom URL scheme in app.json:
//   "scheme": "postdump"
const REDIRECT_URI = makeRedirectUri({
  scheme: 'postdump',
  path: 'auth',
});

export function usePlatformOAuth(platform: Platform, userId: string) {
  const [state, setState] = useState<AuthState>({
    isConnected: false,
    isLoading: true,
    error: null,
  });

  // Check connection status on mount
  useEffect(() => {
    let cancelled = false;

    async function checkStatus() {
      try {
        const res = await fetch(
          `${API_BASE}/auth/${platform}/status?userId=${encodeURIComponent(userId)}`,
        );
        if (!res.ok) throw new Error('Failed to check auth status');
        const data = await res.json();
        if (!cancelled) {
          setState((s) => ({ ...s, isConnected: data.connected, isLoading: false }));
        }
      } catch (err: any) {
        if (!cancelled) {
          setState((s) => ({ ...s, isLoading: false, error: err.message }));
        }
      }
    }

    if (userId) checkStatus();

    return () => {
      cancelled = true;
    };
  }, [platform, userId]);

  // Get the auth URL from backend
  const getAuthUrl = useCallback(async (): Promise<string | null> => {
    try {
      const res = await fetch(`${API_BASE}/auth/${platform}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to start auth');
      }
      const data = await res.json();
      return data.authUrl;
    } catch (err: any) {
      setState((s) => ({ ...s, error: err.message }));
      return null;
    }
  }, [platform, userId]);

  // Connect (starts OAuth flow)
  const connect = useCallback(async (): Promise<boolean> => {
    setState((s) => ({ ...s, isLoading: true, error: null }));

    try {
      const authUrl = await getAuthUrl();
      if (!authUrl) return false;

      // Use expo-web-browser to open the auth flow
      const result = await WebBrowser.openAuthSessionAsync(authUrl, REDIRECT_URI);

      if (result.type !== 'success') {
        setState((s) => ({ ...s, isLoading: false, error: 'Auth cancelled or failed' }));
        return false;
      }

      // Parse the code from the redirect URL
      const url = new URL(result.url);
      const code = url.searchParams.get('code');
      const state2 = url.searchParams.get('state');

      if (!code) {
        setState((s) => ({ ...s, isLoading: false, error: 'No auth code returned' }));
        return false;
      }

      // Exchange code for tokens via our backend
      const cbRes = await fetch(`${API_BASE}/auth/${platform}/callback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, userId }),
      });

      if (!cbRes.ok) {
        const err = await cbRes.json();
        throw new Error(err.error || 'Token exchange failed');
      }

      setState({ isConnected: true, isLoading: false, error: null });
      return true;
    } catch (err: any) {
      setState({ isConnected: false, isLoading: false, error: err.message });
      return false;
    }
  }, [getAuthUrl, platform, userId]);

  // Disconnect
  const disconnect = useCallback(async (): Promise<boolean> => {
    setState((s) => ({ ...s, isLoading: true }));
    try {
      const res = await fetch(`${API_BASE}/auth/${platform}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error('Failed to disconnect');
      setState({ isConnected: false, isLoading: false, error: null });
      return true;
    } catch (err: any) {
      setState((s) => ({ ...s, isLoading: false, error: err.message }));
      return false;
    }
  }, [platform, userId]);

  return {
    ...state,
    connect,
    disconnect,
  };
}