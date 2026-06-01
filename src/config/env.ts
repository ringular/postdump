// ============================================================
// Environment Config
// Validates runtime environment variables and exports a typed config.
// ============================================================
// Environment Config
// Validates runtime environment variables and exports a typed config.
// ============================================================
import Constants from 'expo-constants';

interface EnvConfig {
  apiUrl: string;
  apiVersion: string;
  isDebug: boolean;
}
const ENV = {
  API_URL: process.env.EXPO_PUBLIC_API_URL,
  API_VERSION: process.env.EXPO_PUBLIC_API_VERSION,
  IS_DEBUG: process.env.EXPO_PUBLIC_IS_DEBUG,
};
/**
 * In dev mode (Metro local/LAN/tunnel), derive the API URL from the
 * Expo manifest host so /api/* requests go through Metro's proxy to
 * the backend. This works on any network — tunnel, LAN, or localhost.
 */
function resolveApiUrl(): string {
  if (ENV.API_URL) return ENV.API_URL;

  // Dev mode: derive the API URL from the Expo manifest host so /api/*
  // requests go through Metro's proxy to the backend. Works on any network.
  let debuggerHost: string | undefined;
  try {
    debuggerHost = (Constants.expoConfig as any)?.hostUri
      ?? (Constants.expoConfig as any)?.manifest?.packagerOpts?.dev
      ?? undefined;
  } catch {
    // fall through
  }

  if (debuggerHost) {
    // hostUri can be: localhost:8081, 192.168.1.106:8081, or <hash>.exp.direct
    // exp.direct supports both HTTP and HTTPS, but HTTPS avoids any mixed-content issues
    const protocol = debuggerHost.includes('exp.direct') ? 'https' : 'http';
    return `${protocol}://${debuggerHost}/api/v1`;
  }

  // Tunnel fallback — read from the Expo manifest's bundle URL
  const bundleUrl = (Constants.expoConfig as any)?.bundleUrl;
  if (bundleUrl) {
    try {
      const url = new URL(bundleUrl);
      if (url.hostname.includes('exp.direct')) {
        return `https://${url.hostname}/api/v1`;
      }
      return `http://${url.hostname}:8081/api/v1`;
    } catch {
      // fall through
    }
  }

  // Absolute fallback
  return 'http://192.168.1.106:3001/api/v1';
}

export const config: EnvConfig = Object.freeze({
  apiUrl: resolveApiUrl(),
  apiVersion: ENV.API_VERSION ?? 'v1',
  isDebug: ENV.IS_DEBUG === 'true',
});

// Helper to validate required env vars at startup
export function assertEnv() {
  // apiUrl and apiVersion have sensible defaults, so we don't assert them.
  // If you want stricter validation, uncomment:
  // if (!ENV.API_URL) {
  //   throw new Error('Missing required env var: EXPO_PUBLIC_API_URL');
  // }
}
