"use client";

import { useToday } from "@/lib/hooks/use-today";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSettings } from "@/features/settings/settings-context";
import {} from "@/features/jap/selectors";
import { useJap } from "@/features/jap/use-jap";
import { Card, buttonSecondary, inputBase } from "@/components/ui/primitives";
import { addMonths, monthKey, daysInMonth } from "@/lib/domain/dates";
import { malasIn } from "@/lib/domain/mala";
import { formatDuration, sessionDurationMs } from "@/lib/domain/format";
import type { JapRecord } from "@/lib/domain/types";

type Mode = "day" | "month";

export function HistoryView() {
  const { t } = useSettings();
  const jap = useJap();
  const [mode, setMode] = useState<Mode>("day");
  const [mantraFilter, setMantraFilter] = useState<string>("all");
  const today = useToday();
  const [monthOverride, setMonthOverride] = useState<string | null>(null);
  const month = monthOverride ?? (today ? monthKey(today) : "");

  const records = useMemo(
    () =>
      jap.records.filter(
        (r): r is JapRecord => r.deletedAt === null && r.count > 0 && (mantraFilter === "all" || r.mantraId === mantraFilter),
      ),
    [jap.records, mantraFilter],
  );

  const mantraName = (id: string) => jap.mantras.find((m) => m.id === id)?.text ?? "";

  // Days with activity, newest first, each with its records.
  const byDate = useMemo(() => {
    const map = new Map<string, JapRecord[]>();
    for (const r of records) {
      const list = map.get(r.date) ?? [];
      list.push(r);
      map.set(r.date, list);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [records]);

  const monthTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of records) map.set(r.date, (map.get(r.date) ?? 0) + r.count);
    return map;
  }, [records]);

  const monthDays = daysInMonth(month).filter((d) => (monthTotals.get(d) ?? 0) > 0).reverse();
  const monthTotal = monthDays.reduce((s, d) => s + (monthTotals.get(d) ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-semibold">{t.history.title}</h1>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label={t.history.title} className="inline-flex rounded-full border border-border bg-surface p-1">
          {(["day", "month"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-10 rounded-full px-4 text-sm font-medium ${mode === m ? "bg-primary text-white" : "text-muted"}`}
            >
              {m === "day" ? t.history.byDay : t.history.byMonth}
            </button>
          ))}
        </div>
        <div className="sm:w-64">
          <label htmlFor="history-mantra" className="sr-only">
            {t.history.mantra}
          </label>
          <select id="history-mantra" className={inputBase} value={mantraFilter} onChange={(e) => setMantraFilter(e.target.value)}>
            <option value="all">{t.history.allMantras}</option>
            {jap.mantras.map((m) => (
              <option key={m.id} value={m.id}>
                {m.text}
              </option>
            ))}
          </select>
        </div>
      </div>

      {mode === "day" ? (
        byDate.length === 0 ? (
          <Card>
            <p className="text-muted">{t.history.noHistory}</p>
          </Card>
        ) : (
          <ul className="flex flex-col gap-4">
            {byDate.map(([date, rows]) => {
              const total = rows.reduce((s, r) => s + r.count, 0);
              const malas = rows.reduce((s, r) => s + malasIn(r.count), 0);
              return (
                <li key={date}>
                  <Card className="flex flex-col gap-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <time dateTime={date} className="font-semibold">
                        {date}
                      </time>
                      <span className="text-sm tabular-nums text-muted">
                        {total.toLocaleString()} {t.common.jap} · {malas} {t.common.malas}
                      </span>
                    </div>
                    <ul className="flex flex-col gap-2 border-t border-border pt-3 text-sm">
                      {rows.map((r) => (
                        <li key={r.id} className="flex items-start justify-between gap-3">
                          <span className="min-w-0 truncate font-display text-base">{mantraName(r.mantraId)}</span>
                          <span className="shrink-0 text-right tabular-nums">
                            <span className="font-medium">{r.count.toLocaleString()}</span>
                            <span className="ml-3 text-muted">
                              {formatDuration(sessionDurationMs(r.startedAt, r.lastAt)) ?? t.history.durationUnknown}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </li>
              );
            })}
          </ul>
        )
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <button type="button" className={buttonSecondary} onClick={() => setMonthOverride(addMonths(month, -1))} aria-label={t.history.previousMonth}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <span className="font-semibold tabular-nums" aria-live="polite">
              {month}
            </span>
            <button type="button" className={buttonSecondary} onClick={() => setMonthOverride(addMonths(month, 1))} aria-label={t.history.nextMonth}>
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
          <Card className="flex items-center justify-between">
            <span className="text-sm text-muted">{t.history.totalForMonth}</span>
            <span className="font-display text-2xl font-semibold tabular-nums">{monthTotal.toLocaleString()}</span>
          </Card>
          {monthDays.length === 0 ? (
            <Card>
              <p className="text-muted">{t.history.noHistory}</p>
            </Card>
          ) : (
            <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              {monthDays.map((d) => (
                <li key={d} className="flex items-center justify-between px-4 py-3 text-sm">
                  <time dateTime={d}>{d}</time>
                  <span className="font-medium tabular-nums">{(monthTotals.get(d) ?? 0).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
