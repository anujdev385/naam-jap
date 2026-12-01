// Formats a count of days with the right singular or plural label.
export function dayCount(n: number, one: string, many: string): string {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}

// Formats a duration in milliseconds as a short human-readable string, e.g. "12 min" or "45 sec".
export function formatDuration(ms: number | null): string | null {
  if (ms === null || ms < 0) return null;
  const totalSeconds = Math.round(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds} sec`;
  return `${Math.round(totalSeconds / 60)} min`;
}

export function sessionDurationMs(startedAt: number | null, lastAt: number | null): number | null {
  if (startedAt === null || lastAt === null) return null;
  return Math.max(0, lastAt - startedAt);
}
