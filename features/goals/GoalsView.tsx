"use client";

import { useToday } from "@/lib/hooks/use-today";
import { useState } from "react";
import { useSettings } from "@/features/settings/settings-context";
import { countFor } from "@/features/jap/selectors";
import { useJap } from "@/features/jap/use-jap";
import { Card, ProgressBar, SectionTitle, buttonPrimary, inputBase } from "@/components/ui/primitives";
import { parseGoal } from "@/lib/validation/goal";

export const GOAL_PRESETS = [108, 216, 501, 1008] as const;
export function GoalsView() {
  const { t, settings, update } = useSettings();
  const jap = useJap();
  const [custom, setCustom] = useState("");
  const [error, setError] = useState<string | null>(null);
  const today = useToday();
  if (!today) return <p className="text-muted">{t.common.loading}</p>;
  const done = countFor(jap.records, today);
  const target = settings.dailyTarget;
  const pct = (done / target) * 100;
  const reached = done >= target;

  function setGoal(value: number) {
    update({ dailyTarget: value });
    setError(null);
  }

  function handleCustom(e: React.FormEvent) {
    e.preventDefault();
    const value = parseGoal(custom);
    if (value === null) {
      setError(t.goals.invalidTarget);
      return;
    }
    setGoal(value);
    setCustom("");
  }

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">{t.goals.title}</h1>
        <p className="mt-1 text-muted">{t.goals.subtitle}</p>
      </header>

      <Card className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-medium">{t.goals.progressLabel}</span>
          <span className="tabular-nums text-muted">
            {done.toLocaleString()} / {target.toLocaleString()}
          </span>
        </div>
        <ProgressBar value={pct} label={t.goals.progressLabel} />
        <p role="status" className={`text-sm ${reached ? "font-semibold text-primary-strong" : "text-muted"}`}>
          {reached ? t.goals.completedMessage : t.goals.inProgressMessage}
        </p>
      </Card>

      <section aria-labelledby="presets-heading">
        <SectionTitle id="presets-heading">{t.goals.presets}</SectionTitle>
        <div role="radiogroup" aria-labelledby="presets-heading" className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {GOAL_PRESETS.map((preset) => {
            const selected = settings.dailyTarget === preset;
            return (
              <button
                key={preset}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setGoal(preset)}
                className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border font-display text-2xl font-semibold tabular-nums transition-colors ${
                  selected ? "border-primary bg-primary/10 text-primary-strong" : "border-border bg-surface hover:border-primary/60"
                }`}
              >
                {preset.toLocaleString()}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="custom-heading">
        <SectionTitle id="custom-heading">{t.goals.custom}</SectionTitle>
        <Card>
          <form onSubmit={handleCustom} className="flex flex-col gap-3" noValidate>
            <label htmlFor="custom-goal" className="sr-only">
              {t.goals.customPlaceholder}
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="custom-goal"
                inputMode="numeric"
                className={inputBase}
                value={custom}
                placeholder={t.goals.customPlaceholder}
                onChange={(e) => setCustom(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "custom-goal-error" : undefined}
              />
              <button type="submit" className={buttonPrimary}>
                {t.goals.setGoal}
              </button>
            </div>
            {error ? (
              <p id="custom-goal-error" role="alert" className="text-sm text-primary-strong">
                {error}
              </p>
            ) : null}
          </form>
        </Card>
      </section>
    </div>
  );
}
