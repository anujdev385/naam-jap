"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSettings } from "@/features/settings/settings-context";
import { isActivePath, SIDEBAR_NAV } from "./nav-items";

// Persistent sidebar for tablets and desktops. Hidden below md.
export function SideNav() {
  const pathname = usePathname();
  const { t } = useSettings();

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface px-4 py-6 md:flex">
      <Link href="/" className="mb-8 flex items-center gap-3 px-2">
        <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center rounded-full bg-primary/15 font-display text-xl font-semibold text-primary-strong"
        >
          ॐ
        </span>
        <span className="font-display text-xl font-semibold leading-tight">{t.app.name}</span>
      </Link>

      <nav aria-label={t.nav.primaryLabel}>
        <ul className="flex flex-col gap-1">
          {SIDEBAR_NAV.map((item) => {
            const active = isActivePath(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary/12 text-primary-strong"
                      : "text-muted hover:bg-bg hover:text-ink"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-[18px]" strokeWidth={active ? 2.25 : 1.75} />
                  {t.nav[item.labelKey]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
