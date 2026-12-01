// Cloud sync: push local changes from the outbox, then pull remote changes since the last sync.
// Safe to run repeatedly. Rows are upserted by (user_id, id), so duplicates cannot be created.
import { getSupabase } from "@/lib/supabase/client";
import { deleteKeys, getAll, getOne, STORES, writeMany, type StoreName } from "@/lib/storage/db";
import type { JapRecord, Mantra } from "@/lib/domain/types";
import { applyRemoteMantras, applyRemoteRecords } from "@/features/jap/store";
import { fromRemoteMantra, fromRemoteRecord, toRemoteMantra, toRemoteRecord, type RemoteMantra, type RemoteRecord } from "./mapping";

export type SyncOutcome =
  | { status: "disabled" }
  | { status: "signed-out" }
  | { status: "offline" }
  | { status: "ok"; pushed: number; pulled: number; syncedAt: number }
  | { status: "error"; message: string };

type OutboxRow = { key: string; table: "records" | "mantras"; id: string; queuedAt: number };
type MetaRow = { key: string; value: string };

let running: Promise<SyncOutcome> | null = null;

async function readMeta(key: string): Promise<string | null> {
  return (await getOne<MetaRow>(STORES.meta, key))?.value ?? null;
}

async function writeMeta(key: string, value: string): Promise<void> {
  await writeMany(STORES.meta, [{ key, value }]);
}

// Runs one sync. Concurrent calls share the same run instead of racing.
export function runSync(): Promise<SyncOutcome> {
  running ??= doSync().finally(() => {
    running = null;
  });
  return running;
}

async function doSync(): Promise<SyncOutcome> {
  const client = getSupabase();
  if (!client) return { status: "disabled" };
  if (typeof navigator !== "undefined" && !navigator.onLine) return { status: "offline" };

  const { data } = await client.auth.getSession();
  const session = data.session;
  if (!session) return { status: "signed-out" };
  const userId = session.user.id;

  try {
    // 1. Push queued local changes.
    const outbox = await getAll<OutboxRow>(STORES.outbox);
    const recordIds = outbox.filter((o) => o.table === "records").map((o) => o.id);
    const mantraIds = outbox.filter((o) => o.table === "mantras").map((o) => o.id);

    const localRecords = (await getAll<JapRecord>(STORES.records)).filter((r) => recordIds.includes(r.id));
    const localMantras = (await getAll<Mantra>(STORES.mantras)).filter((m) => mantraIds.includes(m.id));

    if (localRecords.length > 0) {
      const { error } = await client
        .from("jap_records")
        .upsert(localRecords.map((r) => toRemoteRecord(r, userId)), { onConflict: "user_id,id" });
      if (error) throw error;
    }
    if (localMantras.length > 0) {
      const { error } = await client
        .from("mantras")
        .upsert(localMantras.map((m) => toRemoteMantra(m, userId)), { onConflict: "user_id,id" });
      if (error) throw error;
    }

    // Clear an outbox entry only if the row was not edited again while the push was in flight.
    const pushedAt = new Map<string, number>([
      ...localRecords.map((r): [string, number] => [`records:${r.id}`, r.updatedAt]),
      ...localMantras.map((m): [string, number] => [`mantras:${m.id}`, m.updatedAt]),
    ]);
    const freshRecords = await getAll<JapRecord>(STORES.records);
    const freshMantras = await getAll<Mantra>(STORES.mantras);
    const done = outbox
      .filter((o) => {
        const sent = pushedAt.get(o.key);
        if (sent === undefined) return false;
        const current =
          o.table === "records"
            ? freshRecords.find((r) => r.id === o.id)?.updatedAt
            : freshMantras.find((m) => m.id === o.id)?.updatedAt;
        return current === sent;
      })
      .map((o) => o.key);
    if (done.length > 0) await deleteKeys(STORES.outbox as StoreName, done);

    // 2. Pull remote changes since the last successful pull.
    const lastRecords = await readMeta("pulledAt:records");
    let recordQuery = client.from("jap_records").select("*").eq("user_id", userId).order("updated_at", { ascending: true });
    if (lastRecords) recordQuery = recordQuery.gt("updated_at", lastRecords);
    const { data: remoteRecords, error: recErr } = await recordQuery;
    if (recErr) throw recErr;

    const lastMantras = await readMeta("pulledAt:mantras");
    let mantraQuery = client.from("mantras").select("*").eq("user_id", userId).order("updated_at", { ascending: true });
    if (lastMantras) mantraQuery = mantraQuery.gt("updated_at", lastMantras);
    const { data: remoteMantras, error: manErr } = await mantraQuery;
    if (manErr) throw manErr;

    const recRows = (remoteRecords ?? []) as RemoteRecord[];
    const manRows = (remoteMantras ?? []) as RemoteMantra[];
    await applyRemoteRecords(recRows.map(fromRemoteRecord));
    await applyRemoteMantras(manRows.map(fromRemoteMantra));

    if (recRows.length > 0) await writeMeta("pulledAt:records", recRows[recRows.length - 1].updated_at);
    if (manRows.length > 0) await writeMeta("pulledAt:mantras", manRows[manRows.length - 1].updated_at);

    const syncedAt = Date.now();
    await writeMeta("syncedAt", String(syncedAt));
    return { status: "ok", pushed: localRecords.length + localMantras.length, pulled: recRows.length + manRows.length, syncedAt };
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : "unknown" };
  }
}

export async function lastSyncedAt(): Promise<number | null> {
  const v = await readMeta("syncedAt");
  return v ? Number(v) : null;
}

export async function pendingChangeCount(): Promise<number> {
  return (await getAll<OutboxRow>(STORES.outbox)).length;
}
