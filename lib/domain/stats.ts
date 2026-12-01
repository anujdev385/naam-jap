import { addDays, daysInMonth } from "./dates";
import { malasIn } from "./mala";
import type { JapRecord } from "./types";

// Totals per calendar day across all mantras. Deleted records are ignored.
export function dailyTotals(records: JapRecord[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const r of records) {
    if (r.deletedAt !== null) continue;
    totals.set(r.date, (totals.get(r.date) ?? 0) + r.count);
  }
  return totals;
}

export function totalCount(records: JapRecord[]): number {
  return records.reduce((sum, r) => (r.deletedAt === null ? sum + r.count : sum), 0);
}

export function totalMalas(records: JapRecord[]): number {
  return records.reduce((sum, r) => (r.deletedAt === null ? sum + malasIn(r.count) : sum), 0);
}

export function sumForDates(totals: Map<string, number>, dates: string[]): number {
  return dates.reduce((sum, d) => sum + (totals.get(d) ?? 0), 0);
}

// Current streak: consecutive days with Jap, counted back from today.
// If today has no Jap yet, the streak still counts from yesterday, so it is not broken until the day ends.
export function currentStreak(totals: Map<string, number>, today: string): number {
  let cursor = totals.get(today) ? today : addDays(today, -1);
  let streak = 0;
  while ((totals.get(cursor) ?? 0) > 0) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function longestStreak(totals: Map<string, number>): number {
  const days = [...totals.entries()]
    .filter(([, c]) => c > 0)
    .map(([d]) => d)
    .sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of days) {
    run = prev !== null && addDays(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
}

// Last seven days, oldest first, ending today.
export function lastSevenDays(totals: Map<string, number>, today: string) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, count: totals.get(date) ?? 0 };
  });
}

// Number of days in a month where the total met the target.
export function daysTargetMet(totals: Map<string, number>, month: string, target: number): number {
  return daysInMonth(month).filter((d) => (totals.get(d) ?? 0) >= target).length;
}

