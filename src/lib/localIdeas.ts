/**
 * Local-first idea storage via AsyncStorage.
 * Ideas are cached locally before (or alongside) backend sync.
 *
 * Flow:
 *   1. User dumps → saved locally with status 'pending'
 *   2. Backend API call runs in background
 *   3. Success → mark synced; failure → stays pending for retry
 *   4. On app mount, sync any stale pending ideas
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'postdump_local_ideas';

export type LocalIdeaStatus = 'pending' | 'synced' | 'failed';

export interface LocalIdea {
  localId: string;
  ideaId?: string;          // filled after backend creates it
  inputType: 'text' | 'voice' | 'link' | 'photo';
  rawContent: string;
  url?: string;
  imageUri?: string;
  imageUrl?: string;
  createdAt: string;
  status: LocalIdeaStatus;
  errorMessage?: string;
}

/** Save a new idea locally (before backend call). Returns the localId. */
export async function saveLocalIdea(idea: Omit<LocalIdea, 'localId' | 'status' | 'createdAt'>): Promise<string> {
  const localId = `local_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  const entry: LocalIdea = {
    ...idea,
    localId,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const existing = await getLocalIdeasRaw();
  existing.push(entry);
  await AsyncStorage.setItem(KEY, JSON.stringify(existing));
  return localId;
}

/** Mark a local idea as synced (linked to backend ideaId). */
export async function markLocalSynced(localId: string, ideaId: string): Promise<void> {
  const ideas = await getLocalIdeasRaw();
  const updated = ideas.map((i) =>
    i.localId === localId ? { ...i, status: 'synced' as LocalIdeaStatus, ideaId } : i,
  );
  // Keep only recent ideas (last 200), prune old synced ones
  const pruned = pruneOldIdeas(updated);
  await AsyncStorage.setItem(KEY, JSON.stringify(pruned));
}

/** Mark a local idea as failed (backend rejected it). */
export async function markLocalFailed(localId: string, errorMessage: string): Promise<void> {
  const ideas = await getLocalIdeasRaw();
  const updated = ideas.map((i) =>
    i.localId === localId
      ? { ...i, status: 'failed' as LocalIdeaStatus, errorMessage }
      : i,
  );
  await AsyncStorage.setItem(KEY, JSON.stringify(pruneOldIdeas(updated)));
}

/** Get all locally cached ideas (most recent first). */
export async function getLocalIdeas(): Promise<LocalIdea[]> {
  const ideas = await getLocalIdeasRaw();
  return ideas.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
}

/** Get only pending ideas that haven't been synced yet. */
export async function getPendingIdeas(): Promise<LocalIdea[]> {
  const ideas = await getLocalIdeasRaw();
  return ideas.filter((i) => i.status === 'pending').sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
}

/** Clear all local ideas (e.g., on logout). */
export async function clearLocalIdeas(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}

// ──────── internals ────────

async function getLocalIdeasRaw(): Promise<LocalIdea[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LocalIdea[];
  } catch {
    return [];
  }
}

function pruneOldIdeas(ideas: LocalIdea[]): LocalIdea[] {
  // Keep all pending, but limit synced/failed to the most recent 200
  const pending = ideas.filter((i) => i.status === 'pending');
  const resolved = ideas
    .filter((i) => i.status !== 'pending')
    .sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1))
    .slice(0, 200);
  return [...pending, ...resolved];
}
