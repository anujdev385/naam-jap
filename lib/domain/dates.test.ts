import { describe, expect, it } from "vitest";
import { addDays, addMonths, dateKey, daysInMonth, monthKey, parseDateKey } from "./dates";

describe("dateKey", () => {
  it("formats the local calendar day with zero padding", () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("addDays", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("handles leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("round-trips through parseDateKey", () => {
    expect(dateKey(parseDateKey("2026-07-15"))).toBe("2026-07-15");
  });
});

describe("month helpers", () => {
  it("monthKey returns YYYY-MM", () => {
    expect(monthKey("2026-12-01")).toBe("2026-12");
  });

  it("addMonths wraps years in both directions", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
  });

  it("daysInMonth knows February in leap and common years", () => {
    expect(daysInMonth("2028-02")).toHaveLength(29);
    expect(daysInMonth("2026-02")).toHaveLength(28);
    expect(daysInMonth("2026-12")[30]).toBe("2026-12-31");
  });
});
