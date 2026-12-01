"use client";

import { useToday } from "@/lib/hooks/use-today";
import Link from "next/link";
import { ArrowRight, BarChart3, BookOpen, CircleDot, Hand, History, Settings, Target, User } from "lucide-react";
import { useSettings } from "@/features/settings/settings-context";
import { countFor, resolveSelectedMantra, reflectionIndex } from "@/features/jap/selectors";
import { useJap } from "@/features/jap/use-jap";
import { REFLECTIONS } from "@/lib/content/reflections";
import { dayCount } from "@/lib/domain/format";
import { currentStreak, dailyTotals, totalCount } from "@/lib/domain/stats";
import { Card, ProgressBar, SectionTitle, StatTile, buttonPrimary, buttonSecondary } from "@/components/ui/primitives";

export function HomeView() {
  const { t, settings } = useSettings();
  const jap = useJap();
  const today = useToday();
  if (!today) return <p className="text-muted">{t.common.loading}</p>;
  const mantra = resolveSelectedMantra(jap.mantras, settings.selectedMantraId);
  const todayCount = countFor(jap.records, today);
  const todayForMantra = mantra ? countFor(jap.records, today, mantra.id) : 0;
  const lifetime = totalCount(jap.records);
  const totals = dailyTotals(jap.records);
  const streak = currentStreak(totals, today);
  const target = settings.dailyTarget;
  const pct = target > 0 ? (todayCount / target) * 100 : 0;
  const reached = todayCount >= target;
  const reflection = REFLECTIONS[reflectionIndex(today, REFLECTIONS.length)];

  const quick = [
    { href: "/mala", label: t.nav.mala, icon: CircleDot },
    { href: "/mantras", label: t.nav.mantras, icon: BookOpen },
    { href: "/history", label: t.nav.history, icon: History },
    { href: "/progress", label: t.nav.progress, icon: BarChart3 },
    { href: "/goals", label: t.nav.goals, icon: Target },
    { href: "/profile", label: t.nav.profile, icon: User },
    { href: "/settings", label: t.nav.settings, icon: Settings },
  ];

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <p className="text-sm font-medium text-primary-strong">{t.home.greeting}</p>
        <h1 className="text-4xl font-semibold leading-tight md:text-5xl">{t.app.name}</h1>
        <p className="max-w-prose text-muted">{t.home.welcome}</p>
      </section>

      <section className="grid grid-cols-3 gap-2 md:gap-3" aria-label={t.home.todayCount}>
        <StatTile label={t.home.todayCount} value={todayCount.toLocaleString()} />
        <StatTile label={t.home.lifetimeCount} value={lifetime.toLocaleString()} />
        <StatTile label={t.home.streak} value={dayCount(streak, t.common.day, t.common.days)} />
      </section>

      <Card className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-medium">{t.home.targetProgress}</span>
          <span className="text-sm tabular-nums text-muted">
            {todayCount.toLocaleString()} {t.common.of} {target.toLocaleString()}
          </span>
        </div>
        <ProgressBar value={pct} label={t.home.targetProgress} />
        <p className="text-sm text-muted">
          {reached
            ? t.home.targetReached
            : `${(target - todayCount).toLocaleString()} ${t.home.remainingToday}`}
        </p>
        <div className="flex flex-col gap-3 pt-1 sm:flex-row">
          <Link href="/jap" className={`${buttonPrimary} flex-1`}>
            <Hand className="size-4" aria-hidden="true" />
            {t.home.startJap}
          </Link>
          <Link
            href="/jap"
            aria-disabled={todayForMantra === 0}
            tabIndex={todayForMantra === 0 ? -1 : undefined}
            className={`${buttonSecondary} flex-1 ${todayForMantra === 0 ? "pointer-events-none opacity-50" : ""}`}
          >
            {t.home.continueJap}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </Card>

      <section aria-labelledby="selected-mantra-heading">
        <SectionTitle id="selected-mantra-heading">{t.home.selectedMantra}</SectionTitle>
        <Card className="flex items-center justify-between gap-4">
          {mantra ? (
            <>
              <p className="font-display text-2xl font-semibold leading-snug">{mantra.text}</p>
              <Link href="/mantras" className="shrink-0 text-sm font-semibold text-primary-strong hover:underline">
                {t.home.changeMantra}
              </Link>
            </>
          ) : (
            <p className="text-muted">{t.home.noMantra}</p>
          )}
        </Card>
      </section>

      <section aria-labelledby="reflection-heading">
        <SectionTitle id="reflection-heading">{t.home.reflection}</SectionTitle>
        <Card>
          <p className="font-display text-xl leading-relaxed">
            {settings.language === "hi" ? reflection.hi : reflection.en}
          </p>
        </Card>
      </section>

      <section aria-labelledby="quick-heading">
        <SectionTitle id="quick-heading">{t.home.quickAccess}</SectionTitle>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {quick.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-20 flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-soft transition-colors hover:border-primary/60"
              >
                <Icon className="size-5 text-primary-strong" aria-hidden="true" />
                <span className="text-sm font-medium">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
