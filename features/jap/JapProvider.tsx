"use client";

import { useEffect, type ReactNode } from "react";
import { initJapStore } from "./store";

// Starts loading IndexedDB data once, when the app mounts.
export function JapProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    void initJapStore();
  }, []);
  return <>{children}</>;
}
