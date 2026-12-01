"use client";

import { useEffect, useState } from "react";
import { Download, WifiOff, X } from "lucide-react";
import { useSettings } from "@/features/settings/settings-context";
import { useOnline } from "@/lib/hooks/use-online";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Shows an offline notice when the connection drops, and an install prompt when the browser offers one.
export function PwaStatus() {
  const { t } = useSettings();
  const online = useOnline();
  const offline = !online;
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstall);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    setInstallEvent(null);
  }

  return (
    <>
      {offline ? (
        <div role="status" className="fixed inset-x-4 top-4 z-40 mx-auto flex max-w-md items-center gap-3 rounded-full bg-ink px-4 py-2 text-sm text-bg shadow-soft">
          <WifiOff className="size-4 shrink-0" aria-hidden="true" />
          {t.pwa.offlineBanner}
        </div>
      ) : null}

      {installEvent && !dismissed ? (
        <div className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-soft md:bottom-6">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{t.pwa.installTitle}</p>
            <p className="text-sm text-muted">{t.pwa.installBody}</p>
          </div>
          <button type="button" onClick={install} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white">
            <Download className="size-4" aria-hidden="true" />
            {t.pwa.install}
          </button>
          <button type="button" aria-label={t.pwa.dismiss} onClick={() => setDismissed(true)} className="flex size-10 items-center justify-center rounded-full text-muted">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </>
  );
}
