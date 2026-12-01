"use client";

import { useToday } from "@/lib/hooks/use-today";
import { useMemo } from "react";
import { dayCount } from "@/lib/domain/format";
import { useSettings } from "@/features/settings/settings-context";
import { countFor } from "@/features/jap/selectors";
import { useJap } from "@/features/jap/use-jap";
import { Card, SectionTitle, StatTile } from "@/components/ui/primitives";
import { addDays, daysInMonth, monthKey, parseDateKey } from "@/lib/domain/dates";
import { currentStreak, daysTargetMet, dailyTotals, lastSevenDays, longestStreak, totalCount, totalMalas } from "@/lib/domain/stats";

export function ProgressView() {
  const { t, settings } = useSettings();
  const jap = useJap();
  const today = useToday();
  const target = Math.max(1, settings.dailyTarget);
  const totals = useMemo(() => dailyTotals(jap.records), [jap.records]);
  if (!today) return <p className="text-muted">{t.common.loading}</p>;

  const weekStart = addDays(today, -6);
  const weekTotal = Array.from({ length: 7 }, (_, i) => totals.get(addDays(weekStart, i)) ?? 0).reduce((a, b) => a + b, 0);
  const month = monthKey(today);
  const monthTotal = daysInMonth(month).reduce((s, d) => s + (totals.get(d) ?? 0), 0);
  const metDays = daysTargetMet(totals, month, target);
  const elapsedDays = Number(today.slice(8, 10));
  const hasAny = jap.records.some((r) => r.deletedAt === null && r.count > 0);

  const week = lastSevenDays(totals, today);
  const chartMax = Math.max(target, ...week.map((d) => d.count), 1);
  const WIDTH = 280;
  const HEIGHT = 140;
  const barW = 26;
  const gap = (WIDTH - barW * 7) / 6;
  const targetY = HEIGHT - (target / chartMax) * (HEIGHT - 20) - 10;

  // Calendar grid for the current month, starting on the correct weekday.
  const firstDay = parseDateKey(`${month}-01`).getDay();
  const cells: (string | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...daysInMonth(month),
  ];
  const weekdayLabels = t.progress.weekdayShort.split(" ");

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">{t.progress.title}</h1>
      </header>

      {!hasAny ? (
        <Card>
          <p className="text-muted">{t.progress.noData}</p>
        </Card>
      ) : null}

      <section aria-label={t.progress.title} className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label={t.progress.today} value={countFor(jap.records, today).toLocaleString()} />
        <StatTile label={t.progress.week} value={weekTotal.toLocaleString()} />
        <StatTile label={t.progress.month} value={monthTotal.toLocaleString()} />
        <StatTile label={t.progress.lifetime} value={totalCount(jap.records).toLocaleString()} />
        <StatTile label={t.progress.totalMalas} value={totalMalas(jap.records).toLocaleString()} />
        <StatTile label={t.progress.currentStreak} value={dayCount(currentStreak(totals, today), t.common.day, t.common.days)} />
        <StatTile label={t.progress.longestStreak} value={dayCount(longestStreak(totals), t.common.day, t.common.days)} />
        <StatTile label={t.progress.targetCompletion} value={`${metDays} / ${elapsedDays}`} />
      </section>

      <section aria-labelledby="week-chart-heading">
        <SectionTitle id="week-chart-heading">{t.progress.weeklyChart}</SectionTitle>
        <Card>
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label={t.progress.weeklyChart}>
            <line x1="0" x2={WIDTH} y1={targetY} y2={targetY} className="stroke-accent" strokeDasharray="4 4" strokeWidth="1" />
            {week.map((d, i) => {
              const h = (d.count / chartMax) * (HEIGHT - 20);
              const x = i * (barW + gap);
              return (
                <g key={d.date}>
                  <rect
                    x={x}
                    y={HEIGHT - 10 - h}
                    width={barW}
                    height={Math.max(h, d.count > 0 ? 2 : 0)}
                    rx="6"
                    className={d.count >= target ? "fill-primary" : "fill-primary/40"}
                  >
                    <title>{`${d.date}: ${d.count}`}</title>
                  </rect>
                  <text x={x + barW / 2} y={HEIGHT - 0} textAnchor="middle" className="fill-muted" fontSize="10">
                    {parseDateKey(d.date).toLocaleDateString(settings.language === "hi" ? "hi-IN" : "en-IN", { weekday: "narrow" })}
                  </text>
                </g>
              );
            })}
          </svg>
        </Card>
      </section>

      <section aria-labelledby="calendar-heading">
        <SectionTitle id="calendar-heading">
          {t.progress.monthlyCalendar} · {month}
        </SectionTitle>
        <Card>
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-muted" aria-hidden="true">
            {weekdayLabels.map((w, i) => (
              <span key={i}>{w}</span>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {cells.map((d, i) => {
              if (d === null) return <span key={`pad-${i}`} />;
              const c = totals.get(d) ?? 0;
              const level = c === 0 ? "bg-track" : c >= target ? "bg-primary text-white" : "bg-primary/35";
              return (
                <span
                  key={d}
                  title={`${d}: ${c}`}
                  aria-label={`${d}: ${c}`}
                  className={`flex aspect-square items-center justify-center rounded-lg text-xs tabular-nums ${level} ${
                    d === today ? "ring-2 ring-accent ring-offset-1 ring-offset-surface" : ""
                  }`}
                >
                  {Number(d.slice(8, 10))}
                </span>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-muted">{t.progress.daysCompleted}: {[...totals.values()].filter((v) => v > 0).length}</p>
        </Card>
      </section>
    </div>
  );
}
