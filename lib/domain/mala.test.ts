import { describe, expect, it } from "vitest";
import { beadState, malasIn } from "./mala";

describe("beadState", () => {
  it("starts at the first bead when nothing is counted", () => {
    expect(beadState(0)).toEqual({ completed: 0, currentIndex: 0, malaComplete: false });
  });

  it("marks the next bead as current mid-mala", () => {
    expect(beadState(1)).toEqual({ completed: 1, currentIndex: 1, malaComplete: false });
    expect(beadState(107)).toEqual({ completed: 107, currentIndex: 107, malaComplete: false });
  });

  it("completes the mala exactly at 108", () => {
    expect(beadState(108)).toEqual({ completed: 108, currentIndex: null, malaComplete: true });
  });

  it("starts a fresh mala after completion", () => {
    expect(beadState(109)).toEqual({ completed: 1, currentIndex: 1, malaComplete: false });
    expect(beadState(216).malaComplete).toBe(true);
  });
});

describe("malasIn", () => {
  it("counts whole malas only", () => {
    expect(malasIn(0)).toBe(0);
    expect(malasIn(107)).toBe(0);
    expect(malasIn(108)).toBe(1);
    expect(malasIn(1008)).toBe(9);
  });

  it("treats negative input as zero", () => {
    expect(malasIn(-5)).toBe(0);
  });
});
