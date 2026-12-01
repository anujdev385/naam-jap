"use client";

import { useToday } from "@/lib/hooks/use-today";
import { useState } from "react";
import { RotateCcw, Undo2 } from "lucide-react";
import { Dialog, buttonGhost, buttonSecondary, Card, inputBase, ProgressBar } from "@/components/ui/primitives";
import { playClick, vibrate } from "@/lib/feedback/feedback";
import { useSettings } from "@/features/settings/settings-context";
import { countFor, resolveSelectedMantra } from "./selectors";
import { clearError, resetCount, tap, undo } from "./store";
import { useJap } from "./use-jap";
import { beadState } from "@/lib/domain/mala";
import { MALA_SIZE, type Mantra } from "@/lib/domain/types";
import Link from "next/link";

export function JapView() {
  const { t, settings, update } = useSettings();
  const jap = useJap();
  const today = useToday();
  const mantra = resolveSelectedMantra(jap.mantras, settings.selectedMantraId);
  const count = mantra ? countFor(jap.records, today, mantra.id) : 0;
  const dayTotal = countFor(jap.records, today);
  const beads = beadState(count);
  const [resetOpen, setResetOpen] = useState(false);
  const [malaOpen, setMalaOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!today) return <p className="text-muted">{t.common.loading}</p>;
  if (jap.status === "loading") {
    return <p className="text-muted">{t.common.loading}</p>;
  }
  if (jap.status === "error" || !mantra) {
    return (
      <Card>
        <p>{t.errors.storage}</p>
      </Card>
    );
  }

  const target = settings.dailyTarget;
  const remaining = Math.max(0, target - dayTotal);
  const ringPct = (beads.completed / MALA_SIZE) * 100;

  function handleTap() {
    if (!mantra) return;
    const result = tap(mantra.id, today);
    if (!result.accepted) return;
    setNotice(null);
    if (settings.haptics) vibrate(result.malaComplete ? [30, 60, 30] : 12);
    if (settings.sound) playClick();
    if (result.malaComplete) setMalaOpen(true);
  }

  function handleUndo() {
    const done = undo();
    setNotice(done ? null : t.jap.noUndo);
  }

  function handleReset() {
    if (mantra) resetCount(mantra.id, today);
    setResetOpen(false);
    setNotice(null);
  }

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="w-full max-w-sm">
        <label htmlFor="mantra-select" className="mb-2 block text-sm font-medium text-muted">
          {t.jap.selectMantra}
        </label>
        <select
          id="mantra-select"
          className={inputBase}
          value={mantra.id}
          onChange={(e) => update({ selectedMantraId: e.target.value })}
        >
          {jap.mantras.map((m: Mantra) => (
            <option key={m.id} value={m.id}>
              {m.text}
            </option>
          ))}
        </select>
      </div>

      <div className="relative flex size-72 items-center justify-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="60" cy="60" r="54" fill="none" className="stroke-track" strokeWidth="6" />
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            className="stroke-primary transition-[stroke-dashoffset] duration-300"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 54}
            strokeDashoffset={2 * Math.PI * 54 * (1 - ringPct / 100)}
          />
        </svg>
        <div className="flex flex-col items-center text-center" aria-live="polite">
          <span key={count} className="animate-pop font-display text-7xl font-semibold tabular-nums">
            {count.toLocaleString()}
          </span>
          <span className="mt-1 text-sm text-muted">
            {beads.malaComplete ? t.jap.malaComplete : `${beads.completed} / ${MALA_SIZE}`}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleTap}
        className="flex size-44 select-none touch-manipulation items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-strong font-display text-2xl font-semibold text-white shadow-[0_18px_40px_-14px_rgb(200_106_14/0.55)] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        +1 {t.common.jap}
      </button>
      <span className="sr-only">{t.jap.tap}</span>

      <div className="flex w-full max-w-sm flex-col gap-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">{t.jap.malaToday}</span>
          <span className="font-semibold tabular-nums">{Math.floor(count / MALA_SIZE).toLocaleString()}</span>
        </div>
        <ProgressBar value={(dayTotal / Math.max(1, target)) * 100} label={t.jap.target} />
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">
            {t.jap.target}: {target.toLocaleString()}
          </span>
          <span className="font-medium tabular-nums">
            {remaining > 0 ? `${t.jap.remaining}: ${remaining.toLocaleString()}` : t.home.targetReached}
          </span>
        </div>
        <Link href="/goals" className="self-start text-sm font-semibold text-primary-strong hover:underline">
          {t.nav.goals}
        </Link>
      </div>

      <div className="flex w-full max-w-sm items-center justify-center gap-3">
        <button type="button" className={buttonSecondary} onClick={handleUndo} disabled={count === 0 && jap.undoStack.length === 0}>
          <Undo2 className="size-4" aria-hidden="true" />
          {t.jap.undo}
        </button>
        <button type="button" className={buttonGhost} onClick={() => setResetOpen(true)} disabled={count === 0}>
          <RotateCcw className="size-4" aria-hidden="true" />
          {t.common.reset}
        </button>
      </div>

      {notice ? (
        <p role="status" className="text-sm text-muted">
          {notice}
        </p>
      ) : null}

      {jap.error ? (
        <div role="alert" className="flex max-w-sm items-start gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4 text-sm">
          <span className="flex-1">{t.errors.storage}</span>
          <button type="button" className="font-semibold" onClick={clearError}>
            {t.common.close}
          </button>
        </div>
      ) : null}

      <Dialog open={resetOpen} title={t.jap.resetTitle} onClose={() => setResetOpen(false)}>
        <p className="mb-6 text-sm text-muted">{t.jap.resetBody}</p>
        <div className="flex justify-end gap-3">
          <button type="button" className={buttonGhost} onClick={() => setResetOpen(false)}>
            {t.common.cancel}
          </button>
          <button type="button" className={buttonSecondary} onClick={handleReset}>
            {t.jap.resetConfirm}
          </button>
        </div>
      </Dialog>

      <Dialog open={malaOpen} title={t.jap.malaComplete} onClose={() => setMalaOpen(false)}>
        <p className="mb-6 text-sm text-muted">{t.jap.malaCompleteBody}</p>
        <div className="flex justify-end">
          <button type="button" className={buttonSecondary} onClick={() => setMalaOpen(false)}>
            {t.jap.dismiss}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
