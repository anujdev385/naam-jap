"use client";

import { useToday } from "@/lib/hooks/use-today";
import { useSettings } from "@/features/settings/settings-context";
import { countFor, resolveSelectedMantra } from "@/features/jap/selectors";
import { useJap } from "@/features/jap/use-jap";
import { Card, StatTile, SectionTitle } from "@/components/ui/primitives";
import { beadState, malasIn } from "@/lib/domain/mala";
import { totalMalas } from "@/lib/domain/stats";
import { MALA_SIZE, type MalaTheme } from "@/lib/domain/types";

const THEMES: Record<MalaTheme, { done: string; current: string; ring: string }> = {
  saffron: { done: "#e8871e", current: "#c86a0e", ring: "#b8924a" },
  sandalwood: { done: "#b7825a", current: "#7a4b2a", ring: "#c9a27a" },
  tulsi: { done: "#3f8a57", current: "#2b6040", ring: "#8fbf9a" },
};

const RADIUS = 130;
const CENTER = 160;
const BEAD_R = 5.5;

// Positions for 108 beads on a circle, starting at the top and moving clockwise.
const BEADS = Array.from({ length: MALA_SIZE }, (_, i) => {
  const angle = (2 * Math.PI * i) / MALA_SIZE - Math.PI / 2;
  return { x: CENTER + RADIUS * Math.cos(angle), y: CENTER + RADIUS * Math.sin(angle) };
});

export function MalaView() {
  const { t, settings, update } = useSettings();
  const jap = useJap();
  const today = useToday();
  if (!today) return <p className="text-muted">{t.common.loading}</p>;
  const mantra = resolveSelectedMantra(jap.mantras, settings.selectedMantraId);
  const count = mantra ? countFor(jap.records, today, mantra.id) : 0;
  const beads = beadState(count);
  const colours = THEMES[settings.malaTheme];
  const malasToday = jap.records
    .filter((r) => r.date === today && r.deletedAt === null)
    .reduce((sum, r) => sum + malasIn(r.count), 0);
  const lifetimeMalas = totalMalas(jap.records);

  const themeOptions: { value: MalaTheme; label: string }[] = [
    { value: "saffron", label: t.mala.themeSaffron },
    { value: "sandalwood", label: t.mala.themeSandalwood },
    { value: "tulsi", label: t.mala.themeTulsi },
  ];

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">{t.mala.title}</h1>
        <p className="mt-1 text-muted">{t.mala.subtitle}</p>
      </header>

      <div className="flex flex-col items-center gap-4">
        <svg
          viewBox="0 0 320 320"
          role="img"
          aria-label={`${beads.completed} ${t.mala.beadsOf}`}
          className={`w-full max-w-sm ${beads.malaComplete ? "animate-glow" : ""}`}
        >
          <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke={colours.ring} strokeOpacity="0.35" strokeWidth="1.5" />
          {BEADS.map((b, i) => {
            const done = i < beads.completed;
            const isCurrent = beads.currentIndex === i;
            return (
              <circle
                key={i}
                cx={b.x}
                cy={b.y}
                r={isCurrent ? BEAD_R + 1.5 : BEAD_R}
                style={{ fill: done ? colours.done : "var(--track)" }}
                stroke={isCurrent ? colours.current : "none"}
                strokeWidth={isCurrent ? 2.5 : 0}
                className="transition-[fill] duration-300"
              />
            );
          })}
          <text x={CENTER} y={CENTER - 4} textAnchor="middle" className="fill-ink font-display" fontSize="44" fontWeight="600">
            {beads.completed}
          </text>
          <text x={CENTER} y={CENTER + 24} textAnchor="middle" className="fill-muted" fontSize="13">
            {beads.malaComplete ? t.mala.allDone : t.mala.beadsOf}
          </text>
        </svg>

        {beads.malaComplete ? (
          <p role="status" className="text-center font-semibold text-primary-strong">
            {t.mala.completeTitle}: {t.mala.completeBody}
          </p>
        ) : null}

        {mantra && count === 0 ? (
          <p className="max-w-sm text-center text-sm text-muted">
            {mantra.text}
          </p>
        ) : null}
      </div>

      <section className="grid grid-cols-2 gap-3">
        <StatTile label={t.mala.completedMalas} value={malasToday} />
        <StatTile label={t.mala.totalMalas} value={lifetimeMalas} />
      </section>

      <section aria-labelledby="mala-theme-heading">
        <SectionTitle id="mala-theme-heading">{t.mala.themeLabel}</SectionTitle>
        <Card>
          <div role="radiogroup" aria-labelledby="mala-theme-heading" className="flex flex-wrap gap-2">
            {themeOptions.map((opt) => {
              const selected = settings.malaTheme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => update({ malaTheme: opt.value })}
                  className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
                    selected ? "border-primary bg-primary/10" : "border-border bg-surface hover:border-primary/60"
                  }`}
                >
                  <span className="size-4 rounded-full" style={{ background: THEMES[opt.value].done }} aria-hidden="true" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </Card>
      </section>
    </div>
  );
}
