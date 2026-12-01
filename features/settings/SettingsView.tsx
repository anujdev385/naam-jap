"use client";

import { useState } from "react";
import { useSettings, DEFAULT_SETTINGS, type ThemeChoice } from "./settings-context";
import { resetLocalJapData } from "@/features/jap/store";
import { buildExport, downloadJson } from "@/features/data/export";
import { parseGoal } from "@/lib/validation/goal";
import { LANGUAGES, type Language } from "@/lib/i18n";
import { Card, Dialog, SectionTitle, Toggle, buttonGhost, buttonPrimary, buttonSecondary, inputBase } from "@/components/ui/primitives";
import { notifyPermissionChanged, useNotificationPermission } from "@/lib/hooks/use-notification-permission";

const LANGUAGE_LABEL: Record<Language, "languageEn" | "languageHi"> = { en: "languageEn", hi: "languageHi" };
const THEME_OPTIONS: ThemeChoice[] = ["light", "dark", "system"];

export function SettingsView() {
  const { t, settings, update } = useSettings();
  // The input shows the saved target unless the user is typing a new one.
  const [draft, setDraft] = useState<string | null>(null);
  const target = draft ?? String(settings.dailyTarget);
  const [targetError, setTargetError] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const notifState = useNotificationPermission();

  function saveTarget(e: React.FormEvent) {
    e.preventDefault();
    const value = parseGoal(target);
    if (value === null) {
      setTargetError(true);
      return;
    }
    setTargetError(false);
    update({ dailyTarget: value });
    setDraft(null);
    setStatus(null);
  }

  async function requestNotifications() {
    if (typeof Notification === "undefined") return;
    await Notification.requestPermission();
    notifyPermissionChanged();
  }

  async function handleExport() {
    const data = await buildExport(settings);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJson(`naam-jap-export-${stamp}.json`, data);
    setStatus(t.settings.exportDone);
  }

  async function handleReset() {
    await resetLocalJapData();
    update({ ...DEFAULT_SETTINGS });
    setResetOpen(false);
    setStatus(t.settings.resetDone);
  }

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">{t.settings.title}</h1>
      </header>

      <section aria-labelledby="general-heading" className="flex flex-col gap-3">
        <SectionTitle id="general-heading">{t.settings.language}</SectionTitle>
        <Card className="flex flex-col gap-6">
          <fieldset className="flex flex-col gap-3">
            <legend className="sr-only">{t.settings.language}</legend>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((code) => {
                const selected = settings.language === code;
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => update({ language: code })}
                    className={`min-h-11 rounded-full border px-5 text-sm font-medium ${
                      selected ? "border-primary bg-primary text-white" : "border-border bg-surface hover:border-primary/60"
                    }`}
                  >
                    {t.settings[LANGUAGE_LABEL[code]]}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <fieldset className="flex flex-col gap-3">
            <legend className="text-sm font-medium text-muted">{t.settings.theme}</legend>
            <div className="flex flex-wrap gap-2">
              {THEME_OPTIONS.map((choice) => {
                const selected = settings.theme === choice;
                const label = choice === "light" ? t.settings.themeLight : choice === "dark" ? t.settings.themeDark : t.settings.themeSystem;
                return (
                  <button
                    key={choice}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => update({ theme: choice })}
                    className={`min-h-11 rounded-full border px-5 text-sm font-medium ${
                      selected ? "border-primary bg-primary text-white" : "border-border bg-surface hover:border-primary/60"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </Card>
      </section>

      <section aria-labelledby="practice-heading" className="flex flex-col gap-3">
        <SectionTitle id="practice-heading">{t.settings.dailyTarget}</SectionTitle>
        <Card className="flex flex-col gap-5">
          <form onSubmit={saveTarget} className="flex flex-col gap-3 sm:flex-row" noValidate>
            <label htmlFor="settings-target" className="sr-only">
              {t.settings.dailyTarget}
            </label>
            <input
              id="settings-target"
              inputMode="numeric"
              className={inputBase}
              value={target}
              onChange={(e) => setDraft(e.target.value)}
              aria-invalid={targetError ? true : undefined}
            />
            <button type="submit" className={buttonPrimary}>
              {t.common.save}
            </button>
          </form>
          {targetError ? (
            <p role="alert" className="text-sm text-primary-strong">
              {t.goals.invalidTarget}
            </p>
          ) : null}
          <Toggle
            checked={settings.haptics}
            onChange={(v) => update({ haptics: v })}
            label={t.settings.haptics}
            description={t.settings.hapticsNote}
          />
          <Toggle checked={settings.sound} onChange={(v) => update({ sound: v })} label={t.settings.sound} description={t.settings.soundNote} />
        </Card>
      </section>

      <section aria-labelledby="reminder-heading" className="flex flex-col gap-3">
        <SectionTitle id="reminder-heading">{t.settings.reminders}</SectionTitle>
        <Card className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="reminder-time" className="font-medium">
              {t.settings.reminderTime}
            </label>
            <div className="flex gap-3">
              <input
                id="reminder-time"
                type="time"
                className={inputBase}
                value={settings.reminderTime ?? ""}
                onChange={(e) => update({ reminderTime: e.target.value || null })}
              />
              {settings.reminderTime ? (
                <button type="button" className={buttonGhost} onClick={() => update({ reminderTime: null })}>
                  {t.settings.none}
                </button>
              ) : null}
            </div>
            <p className="text-sm text-muted">{t.settings.reminderNote}</p>
          </div>
          {notifState === "unsupported" ? (
            <p className="text-sm text-muted">{t.settings.reminderUnsupported}</p>
          ) : notifState === "denied" ? (
            <p className="text-sm text-muted">{t.settings.reminderDenied}</p>
          ) : notifState !== "granted" ? (
            <button type="button" className={buttonSecondary} onClick={requestNotifications}>
              {t.settings.reminderPermission}
            </button>
          ) : null}
        </Card>
      </section>

      <section aria-labelledby="cloud-heading" className="flex flex-col gap-3">
        <SectionTitle id="cloud-heading">{t.settings.cloudSync}</SectionTitle>
        <Card className="flex flex-col gap-4">
          <Toggle
            checked={settings.cloudSync}
            onChange={(v) => update({ cloudSync: v })}
            label={t.settings.cloudSync}
            description={t.settings.cloudSyncNote}
          />
        </Card>
      </section>

      <section aria-labelledby="data-heading" className="flex flex-col gap-3">
        <SectionTitle id="data-heading">{t.settings.exportData}</SectionTitle>
        <Card className="flex flex-col gap-4">
          <p className="text-sm text-muted">{t.settings.exportNote}</p>
          <div>
            <button type="button" className={buttonSecondary} onClick={handleExport}>
              {t.settings.exportData}
            </button>
          </div>
        </Card>
        <Card className="flex flex-col gap-4">
          <p className="text-sm text-muted">{t.settings.resetBody}</p>
          <div>
            <button
              type="button"
              className="inline-flex min-h-11 items-center rounded-full border border-primary/50 px-5 text-sm font-semibold text-primary-strong"
              onClick={() => setResetOpen(true)}
            >
              {t.settings.resetData}
            </button>
          </div>
        </Card>
      </section>

      {status ? (
        <p role="status" className="text-sm text-muted">
          {status}
        </p>
      ) : null}

      <Dialog open={resetOpen} title={t.settings.resetTitle} onClose={() => setResetOpen(false)}>
        <p className="mb-6 text-sm text-muted">{t.settings.resetBody}</p>
        <div className="flex justify-end gap-3">
          <button type="button" className={buttonGhost} onClick={() => setResetOpen(false)}>
            {t.common.cancel}
          </button>
          <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-primary-strong px-5 text-sm font-semibold text-white" onClick={handleReset}>
            {t.settings.resetConfirm}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
