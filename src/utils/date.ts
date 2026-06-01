/**
 * Date formatting utilities for PostDump.
 *
 * formatRelativeTime — humanized relative timestamps ("2m ago")
 * Used across cards, drafts detail, reply detail, and dump history.
 */

/**
 * Formats an ISO 8601 string into a human-friendly relative timestamp.
 *
 * Examples:
 *   now     → "just now"
 *   30s ago → "30s ago"
 *   5m ago  → "5m ago"
 *   3h ago  → "3h ago"
 *   2d ago  → "2d ago"
 *   8d ago  → "May 2" (short date fallback)
 */
export function formatRelativeTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();

  // Future or invalid dates
  if (diffMs < 0 || isNaN(diffMs)) return formatShortDate(d);

  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return formatShortDate(d);
}

/** "May 2" style short date. */
export function formatShortDate(d: Date): string {
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}
