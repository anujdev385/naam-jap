import { STORES, getAll } from "@/lib/storage/db";
import type { JapRecord, Mantra } from "@/lib/domain/types";
import type { Settings } from "@/features/settings/settings-context";

// Builds a JSON backup of everything stored on this device.
export async function buildExport(settings: Settings) {
  const [records, mantras] = await Promise.all([
    getAll<JapRecord>(STORES.records),
    getAll<Mantra>(STORES.mantras),
  ]);
  return {
    app: "naam-jap",
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    mantras,
    records,
  };
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke after the download has started.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
