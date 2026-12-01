"use client";

import { useSyncExternalStore } from "react";
import { getJapState, INITIAL_JAP_STATE, subscribeJap, type JapState } from "./store";

// Reads the Jap store. Server render and first client render use the same loading state.
export function useJap(): JapState {
  return useSyncExternalStore(subscribeJap, getJapState, () => INITIAL_JAP_STATE);
}
