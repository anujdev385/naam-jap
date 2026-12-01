export const MIN_GOAL = 1;
export const MAX_GOAL = 100_000;

// Accepts only whole numbers in range. Returns null when the input is invalid.
export function parseGoal(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= MIN_GOAL && n <= MAX_GOAL ? n : null;
}
