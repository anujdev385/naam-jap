import { MALA_SIZE } from "./types";

export type BeadState = {
  // Beads completed in the current mala, 0 to MALA_SIZE.
  completed: number;
  // Index of the bead to be counted next, or null when the mala is complete.
  currentIndex: number | null;
  malaComplete: boolean;
};

// Maps a running count to bead state. A count of exactly 108 means one full mala is complete.
export function beadState(count: number): BeadState {
  if (count <= 0) return { completed: 0, currentIndex: 0, malaComplete: false };
  const remainder = count % MALA_SIZE;
  if (remainder === 0) {
    return { completed: MALA_SIZE, currentIndex: null, malaComplete: true };
  }
  return { completed: remainder, currentIndex: remainder, malaComplete: false };
}

export function malasIn(count: number): number {
  return Math.floor(Math.max(0, count) / MALA_SIZE);
}
