import { describe, expect, it } from "vitest";
import { currentStreak, dailyTotals, daysTargetMet, lastSevenDays, longestStreak, totalCount, totalMalas } from "./stats";
import type { JapRecord } from "./types";

const rec = (date: string, count: number, extra: Partial<JapRecord> = {}): JapRecord => ({
  id: `${date}-${count}-${Math.random()}`,
  date,
  mantraId: "m1",
  count,
  startedAt: null,
  lastAt: null,
  updatedAt: 0,
  deletedAt: null,
  ...extra,
});

describe("dailyTotals", () => {
  it("sums counts per day across mantras and ignores deleted records", () => {
    const totals = dailyTotals([
      rec("2026-12-01", 100),
      rec("2026-12-01", 8),
      rec("2026-12-02", 50, { deletedAt: 123 }),
    ]);
    expect(totals.get("2026-12-01")).toBe(108);
    expect(totals.has("2026-12-02")).toBe(false);
  });
});

describe("streaks", () => {
  const t = (...days: string[]) => new Map(days.map((d) => [d, 1]));

  it("counts consecutive days ending today", () => {
    expect(currentStreak(t("2026-11-29", "2026-11-30", "2026-12-01"), "2026-12-01")).toBe(3);
  });

  it("keeps the streak alive when today has no Jap yet", () => {
    expect(currentStreak(t("2026-11-29", "2026-11-30"), "2026-12-01")).toBe(2);
  });

  it("breaks after a missed day", () => {
    expect(currentStreak(t("2026-11-28", "2026-11-30"), "2026-12-01")).toBe(1);
    expect(currentStreak(t("2026-11-27"), "2026-12-01")).toBe(0);
  });

  it("finds the longest run across month boundaries", () => {
    const longest = longestStreak(t("2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-05", "2026-12-06"));
    expect(longest).toBe(4);
  });

  it("returns zero for empty history", () => {
    expect(longestStreak(new Map())).toBe(0);
    expect(currentStreak(new Map(), "2026-12-01")).toBe(0);
  });
});

describe("weekly and monthly summaries", () => {
  it("lastSevenDays returns seven days, oldest first, ending today", () => {
    const week = lastSevenDays(new Map([["2026-12-01", 20]]), "2026-12-01");
    expect(week).toHaveLength(7);
    expect(week[0].date).toBe("2026-11-25");
    expect(week[6]).toEqual({ date: "2026-12-01", count: 20 });
  });

  it("daysTargetMet counts only days in the given month", () => {
    const totals = new Map([
      ["2026-12-01", 108],
      ["2026-12-02", 200],
      ["2026-11-30", 500],
    ]);
    expect(daysTargetMet(totals, "2026-12", 108)).toBe(2);
    expect(daysTargetMet(totals, "2026-12", 201)).toBe(0);
  });
});

describe("lifetime totals", () => {
  it("totalCount ignores deleted rows", () => {
    expect(totalCount([rec("2026-12-01", 5), rec("2026-12-02", 7, { deletedAt: 1 })])).toBe(5);
  });

  it("totalMalas counts completed 108s per record", () => {
    expect(totalMalas([rec("2026-12-01", 216), rec("2026-12-02", 107), rec("2026-12-03", 108)])).toBe(3);
  });
});
