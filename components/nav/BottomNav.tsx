"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSettings } from "@/features/settings/settings-context";
import { isActivePath, MOBILE_NAV } from "./nav-items";

// Fixed bottom navigation for phones and small tablets. Hidden from md upward.
export function BottomNav() {
  const pathname = usePathname();
  const { t } = useSettings();

  return (
    <nav
      aria-label={t.nav.mobileLabel}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {MOBILE_NAV.map((item) => {
          const active = isActivePath(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? "text-primary-strong" : "text-muted hover:text-ink"
                }`}
              >
                <Icon aria-hidden="true" className="size-5" strokeWidth={active ? 2.25 : 1.75} />
                <span>{t.nav[item.labelKey]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
