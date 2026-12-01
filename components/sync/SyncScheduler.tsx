"use client";

import { useEffect } from "react";
import { useSettings } from "@/features/settings/settings-context";
import { subscribeJap, getJapState } from "@/features/jap/store";
import { runSync } from "@/features/sync/engine";
import { isCloudConfigured } from "@/lib/supabase/client";

const PERIODIC_MS = 60_000;
const AFTER_WRITE_DEBOUNCE_MS = 3_000;

// Runs cloud sync when it is enabled: periodically, when the device comes back online, and shortly after local changes settle.
// Does nothing when cloud sync is off, the user is signed out, or the build has no Supabase config.
export function SyncScheduler() {
  const { settings } = useSettings();
  const enabled = settings.cloudSync && isCloudConfigured();

  useEffect(() => {
    if (!enabled) return;

    const trigger = () => void runSync();
    trigger();

    const interval = window.setInterval(trigger, PERIODIC_MS);
    window.addEventListener("online", trigger);

    let debounce: number | undefined;
    let wasPending = getJapState().pendingWrites > 0;
    const unsubscribe = subscribeJap(() => {
      const pending = getJapState().pendingWrites > 0;
      // Fire once per burst: when writes go from pending to settled.
      if (wasPending && !pending) {
        window.clearTimeout(debounce);
        debounce = window.setTimeout(trigger, AFTER_WRITE_DEBOUNCE_MS);
      }
      wasPending = pending;
    });

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(debounce);
      window.removeEventListener("online", trigger);
      unsubscribe();
    };
  }, [enabled]);

  return null;
}
