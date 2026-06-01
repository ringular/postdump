// ============================================================
// Auth & Platform Connection API Service
// ============================================================
import { get, post } from './api';

export interface AuthStatus {
  linkedin: boolean;
  x: boolean;
  accounts: Array<{ provider: string; isConnected: boolean; lastSyncedAt?: string }>;
}

export interface ConfiguredProviders {
  linkedin: boolean;
  x: boolean;
}

export async function getAuthStatus(userId: string): Promise<AuthStatus> {
  const { status, accounts } = await get<{ status: any; accounts: any[] }>('/auth/status', { userId });
  return {
    linkedin: status.linkedin || false,
    x: status.x || false,
    accounts: accounts || [],
  };
}

export async function getConfiguredProviders(): Promise<ConfiguredProviders> {
  const data = await get<ConfiguredProviders>('/auth/configured');
  return data;
}

export async function disconnectPlatform(userId: string, provider: 'linkedin' | 'x'): Promise<void> {
  await post('/auth/disconnect', { userId, provider });
}
