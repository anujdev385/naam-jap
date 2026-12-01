"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Star } from "lucide-react";
import { useSettings } from "@/features/settings/settings-context";
import { addMantra, toggleFavourite } from "@/features/jap/store";
import { useJap } from "@/features/jap/use-jap";
import { Card, SectionTitle, buttonPrimary, inputBase } from "@/components/ui/primitives";
import { validateMantraInput, type MantraErrorKey } from "@/lib/validation/mantra";
import { MANTRA_DESCRIPTION_MAX, MANTRA_TEXT_MAX } from "@/lib/validation/mantra";
import type { Dictionary } from "@/lib/i18n/en";
import type { Mantra } from "@/lib/domain/types";

function errorText(t: Dictionary, key: MantraErrorKey): string {
  return t.mantras[key];
}

export function MantrasView() {
  const { t, settings, update } = useSettings();
  const jap = useJap();
  const [query, setQuery] = useState("");
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<{ text?: MantraErrorKey; description?: MantraErrorKey }>({});
  const [added, setAdded] = useState(false);

  const totalsByMantra = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of jap.records) {
      if (r.deletedAt !== null) continue;
      map.set(r.mantraId, (map.get(r.mantraId) ?? 0) + r.count);
    }
    return map;
  }, [jap.records]);

  const filtered = jap.mantras.filter((m) => {
    if (favouritesOnly && !m.isFavourite) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return m.text.toLowerCase().includes(q) || m.description.toLowerCase().includes(q) || (m.descriptionHi ?? "").includes(query.trim());
  });

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const result = validateMantraInput({ text, description });
    if (!result.ok) {
      setErrors({
        text: result.errors.text,
        description: result.errors.description,
      });
      setAdded(false);
      return;
    }
    addMantra({ text: result.text, description: result.description });
    setText("");
    setDescription("");
    setErrors({});
    setAdded(true);
  }

  function mantraDescription(m: Mantra): string {
    if (settings.language === "hi" && m.descriptionHi) return m.descriptionHi;
    return m.description;
  }

  function historyFor(mantra: Mantra) {
    const rows = jap.records
      .filter((r) => r.mantraId === mantra.id && r.deletedAt === null && r.count > 0)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 14);
    return rows;
  }

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">{t.mantras.title}</h1>
      </header>

      <div className="flex flex-col gap-3">
        <label htmlFor="mantra-search" className="sr-only">
          {t.common.search}
        </label>
        <input
          id="mantra-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.mantras.searchPlaceholder}
          className={inputBase}
        />
        <div className="flex gap-2" role="group" aria-label={t.mantras.all}>
          {[
            { key: "all", label: t.mantras.all, active: !favouritesOnly },
            { key: "fav", label: t.mantras.favouritesOnly, active: favouritesOnly },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              aria-pressed={opt.active}
              onClick={() => setFavouritesOnly(opt.key === "fav")}
              className={`min-h-10 rounded-full border px-4 text-sm font-medium ${
                opt.active ? "border-primary bg-primary text-white" : "border-border bg-surface"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="flex flex-col gap-3">
        {filtered.length === 0 ? <li className="text-muted">{t.mantras.empty}</li> : null}
        {filtered.map((m) => {
          const isSelected = settings.selectedMantraId === m.id || (!settings.selectedMantraId && jap.mantras[0]?.id === m.id);
          const isOpen = expanded === m.id;
          const total = totalsByMantra.get(m.id) ?? 0;
          return (
            <li key={m.id}>
              <Card className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="font-display text-2xl font-semibold leading-snug">{m.text}</p>
                    {m.isCustom ? (
                      <span className="text-xs font-medium uppercase tracking-wide text-accent">{t.mantras.customTag}</span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label={m.isFavourite ? t.mantras.favouriteRemove : t.mantras.favouriteAdd}
                    aria-pressed={m.isFavourite}
                    onClick={() => toggleFavourite(m.id)}
                    className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-bg"
                  >
                    <Star
                      className={`size-5 ${m.isFavourite ? "fill-accent text-accent" : "text-muted"}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <p className="text-sm text-muted">{mantraDescription(m)}</p>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm tabular-nums text-muted">
                    {t.mantras.totalJap}: <span className="font-semibold text-ink">{total.toLocaleString()}</span>
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : m.id)}
                      aria-expanded={isOpen}
                      className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 text-sm font-medium text-muted hover:text-ink"
                    >
                      {t.mantras.historyTitle}
                      {isOpen ? <ChevronUp className="size-4" aria-hidden="true" /> : <ChevronDown className="size-4" aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => update({ selectedMantraId: m.id })}
                      aria-pressed={isSelected}
                      className={`min-h-10 rounded-full px-4 text-sm font-semibold ${
                        isSelected ? "bg-primary/15 text-primary-strong" : "border border-border bg-surface hover:border-primary/60"
                      }`}
                    >
                      {isSelected ? t.mantras.selected : t.mantras.select}
                    </button>
                  </div>
                </div>

                {isOpen ? (
                  <div className="border-t border-border pt-4">
                    {historyFor(m).length === 0 ? (
                      <p className="text-sm text-muted">{t.mantras.noHistory}</p>
                    ) : (
                      <ul className="flex flex-col gap-2 text-sm">
                        {historyFor(m).map((r) => (
                          <li key={r.id} className="flex justify-between tabular-nums">
                            <span className="text-muted">{r.date}</span>
                            <span className="font-medium">{r.count.toLocaleString()}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="add-mantra-heading">
        <SectionTitle id="add-mantra-heading">{t.mantras.addTitle}</SectionTitle>
        <Card>
          <form onSubmit={handleAdd} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-2">
              <label htmlFor="mantra-text" className="text-sm font-medium">
                {t.mantras.textLabel}
              </label>
              <input
                id="mantra-text"
                className={inputBase}
                value={text}
                maxLength={MANTRA_TEXT_MAX + 20}
                onChange={(e) => setText(e.target.value)}
                aria-invalid={errors.text ? true : undefined}
                aria-describedby={errors.text ? "mantra-text-error" : undefined}
              />
              {errors.text ? (
                <p id="mantra-text-error" role="alert" className="text-sm text-primary-strong">
                  {errorText(t, errors.text)}
                </p>
              ) : null}
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="mantra-description" className="text-sm font-medium">
                {t.mantras.descriptionLabel}
              </label>
              <textarea
                id="mantra-description"
                rows={3}
                className={`${inputBase} py-3`}
                value={description}
                maxLength={MANTRA_DESCRIPTION_MAX + 50}
                onChange={(e) => setDescription(e.target.value)}
                aria-invalid={errors.description ? true : undefined}
              />
              {errors.description ? (
                <p role="alert" className="text-sm text-primary-strong">
                  {errorText(t, errors.description)}
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-4">
              <button type="submit" className={buttonPrimary}>
                {t.mantras.addButton}
              </button>
              {added ? (
                <span role="status" className="text-sm text-muted">
                  ✓
                </span>
              ) : null}
            </div>
          </form>
        </Card>
      </section>
    </div>
  );
}
