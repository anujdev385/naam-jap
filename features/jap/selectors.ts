import type { JapRecord, Mantra } from "@/lib/domain/types";

// Returns the selected mantra, or the first mantra when the saved selection no longer exists.
export function resolveSelectedMantra(mantras: Mantra[], selectedId: string | null): Mantra | undefined {
  return mantras.find((m) => m.id === selectedId) ?? mantras[0];
}

export function countFor(records: JapRecord[], date: string, mantraId?: string): number {
  return records.reduce((sum, r) => {
    if (r.deletedAt !== null || r.date !== date) return sum;
    if (mantraId && r.mantraId !== mantraId) return sum;
    return sum + r.count;
  }, 0);
}

// Picks one of the reflections based on the day of the year, so it changes daily but stays stable within a day.
export function reflectionIndex(date: string, length: number): number {
  if (!date) return 0;
  const [y, m, d] = date.split("-").map(Number);
  const start = Date.UTC(y, 0, 0);
  const current = Date.UTC(y, m - 1, d);
  const dayOfYear = Math.floor((current - start) / 86_400_000);
  return dayOfYear % length;
}
