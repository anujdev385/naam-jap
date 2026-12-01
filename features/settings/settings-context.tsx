"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getDictionary, type Language } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n/en";
import { readKV, writeKV } from "@/lib/storage/kv";
import type { MalaTheme } from "@/lib/domain/types";

export type ThemeChoice = "light" | "dark" | "system";

export type Settings = {
  language: Language;
  theme: ThemeChoice;
  dailyTarget: number;
  haptics: boolean;
  sound: boolean;
  reminderTime: string | null;
  cloudSync: boolean;
  selectedMantraId: string | null;
  malaTheme: MalaTheme;
};

export const DEFAULT_SETTINGS: Settings = {
  language: "en",
  theme: "system",
  dailyTarget: 108,
  haptics: true,
  sound: false,
  reminderTime: null,
  cloudSync: false,
  selectedMantraId: null,
  malaTheme: "saffron",
};

const SETTINGS_KEY = "settings";

// Minimal external store. Settings live here so every component and tab reads the same snapshot.
let snapshot: Settings | null = null;
const listeners = new Set<() => void>();

function loadSnapshot(): Settings {
  if (snapshot === null) {
    snapshot = { ...DEFAULT_SETTINGS, ...readKV<Partial<Settings>>(SETTINGS_KEY, {}) };
  }
  return snapshot;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep other open tabs in sync when settings change elsewhere.
  const onStorage = (event: StorageEvent) => {
    if (event.key === "naamjap:" + SETTINGS_KEY) {
      snapshot = null;
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function setSettingsSnapshot(next: Settings) {
  snapshot = next;
  writeKV(SETTINGS_KEY, next);
  emit();
}

function resolveTheme(choice: ThemeChoice): "light" | "dark" {
  if (choice !== "system") return choice;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

type SettingsContextValue = {
  settings: Settings;
  t: Dictionary;
  update: (patch: Partial<Settings>) => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  // Server and first client render use defaults; the saved values apply right after hydration.
  const settings = useSyncExternalStore(subscribe, loadSnapshot, () => DEFAULT_SETTINGS);

  // Apply language and theme to the document whenever they change.
  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.language;

    const apply = () => root.setAttribute("data-theme", resolveTheme(settings.theme));
    apply();

    if (settings.theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [settings.language, settings.theme]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettingsSnapshot({ ...loadSnapshot(), ...patch });
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({ settings, t: getDictionary(settings.language), update }),
    [settings, update],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
