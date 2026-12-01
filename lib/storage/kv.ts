// Small key-value wrapper. Phase 1 uses localStorage for settings only.
// Phase 5 replaces the backend with IndexedDB; callers keep the same API.
const PREFIX = "naamjap:";

export function readKV<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    // Corrupt or inaccessible storage must never crash the app.
    return fallback;
  }
}

export function writeKV<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Quota or privacy-mode errors are ignored here; Phase 5 adds error reporting.
  }
}
