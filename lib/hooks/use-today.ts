"use client";

import { useSyncExternalStore } from "react";
import { dateKey } from "@/lib/domain/dates";

function subscribe(onChange: () => void) {
  // Refresh when the user returns to the app, so the day rolls over correctly after midnight.
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

// Today's local date as "YYYY-MM-DD". Empty on the server, so prerendering never bakes in a build-time date.
export function useToday(): string {
  return useSyncExternalStore(
    subscribe,
    () => dateKey(new Date()),
    () => "",
  );
}
