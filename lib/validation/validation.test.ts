import { describe, expect, it } from "vitest";
import { MANTRA_TEXT_MAX, validateMantraInput } from "./mantra";
import { parseGoal } from "./goal";

describe("validateMantraInput", () => {
  it("rejects empty text", () => {
    const r = validateMantraInput({ text: "   ", description: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.text).toBe("textRequired");
  });

  it("rejects text over the limit", () => {
    const r = validateMantraInput({ text: "a".repeat(MANTRA_TEXT_MAX + 1), description: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.text).toBe("textTooLong");
  });

  it("normalises whitespace and trims", () => {
    const r = validateMantraInput({ text: "  Om   Shanti  ", description: " note " });
    expect(r).toEqual({ ok: true, text: "Om Shanti", description: "note" });
  });
});

describe("parseGoal", () => {
  it("accepts whole numbers in range", () => {
    expect(parseGoal("108")).toBe(108);
    expect(parseGoal(" 1008 ")).toBe(1008);
    expect(parseGoal("100000")).toBe(100000);
  });

  it("rejects decimals, signs, text and out-of-range values", () => {
    for (const bad of ["", "0", "-5", "10.5", "abc", "100001", "1e3"]) {
      expect(parseGoal(bad)).toBeNull();
    }
  });
});
