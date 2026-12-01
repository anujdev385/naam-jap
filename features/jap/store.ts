// Jap data store. Source of truth in memory, persisted to IndexedDB on every change.
// Writes are serialised through one queue, so rapid taps are saved in order.
import { DEFAULT_MANTRAS } from "@/lib/content/defaults";
import { MALA_SIZE, type JapRecord, type Mantra } from "@/lib/domain/types";
import { deleteKeys, getAll, getOne, STORES, clearStores, writeMany } from "@/lib/storage/db";
import { mergeRows } from "@/features/sync/merge";

export type StoreStatus = "loading" | "ready" | "error";

export type JapState = {
  status: StoreStatus;
  records: JapRecord[];
  mantras: Mantra[];
  // Record ids of recent taps, newest last. Used by Undo. Kept in memory only.
  undoStack: string[];
  error: string | null;
  // Shows that writes are waiting for the device to save. Cleared once the queue is empty.
  pendingWrites: number;
};

const UNDO_LIMIT = 50;
// Taps closer together than this are treated as accidental duplicates.
export const MIN_TAP_GAP_MS = 120;

let state: JapState = {
  status: "loading",
  records: [],
  mantras: [],
  undoStack: [],
  error: null,
  pendingWrites: 0,
};

const listeners = new Set<() => void>();
let lastTapAt = 0;
let writeChain: Promise<void> = Promise.resolve();
let initStarted = false;

function emit() {
  listeners.forEach((l) => l());
}

function set(patch: Partial<JapState>) {
  state = { ...state, ...patch };
  emit();
}

export function getJapState(): JapState {
  return state;
}

export function subscribeJap(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const INITIAL_JAP_STATE: JapState = {
  status: "loading",
  records: [],
  mantras: [],
  undoStack: [],
  error: null,
  pendingWrites: 0,
};

// Queue a durable write. Failures are reported, but the in-memory state is kept so no count is lost in the session.
function enqueue(work: () => Promise<void>) {
  set({ pendingWrites: state.pendingWrites + 1 });
  writeChain = writeChain
    .then(work)
    .catch(() => {
      set({ error: "storage" });
    })
    .finally(() => {
      set({ pendingWrites: Math.max(0, state.pendingWrites - 1) });
    });
}

function outboxRow(table: "records" | "mantras", id: string) {
  return { key: `${table}:${id}`, table, id, queuedAt: Date.now() };
}

// Default mantras get consecutive timestamps, so their order is stable on every device.
function seedDefaultMantras(): Mantra[] {
  const base = Date.now();
  return DEFAULT_MANTRAS.map((m, i) => ({
    ...m,
    isFavourite: false,
    createdAt: base + i,
    updatedAt: base + i,
  }));
}

// Undo history survives refresh, so Undo still works after the page is reloaded.
function persistUndo(stack: string[]) {
  enqueue(() => writeMany(STORES.meta, [{ key: "undoStack", value: stack }]));
}

export async function initJapStore(): Promise<void> {
  if (initStarted) return;
  initStarted = true;
  try {
    const [records, mantras] = await Promise.all([
      getAll<JapRecord>(STORES.records),
      getAll<Mantra>(STORES.mantras),
    ]);
    let loadedMantras = mantras;
    if (mantras.length === 0) {
      loadedMantras = seedDefaultMantras();
      await writeMany(STORES.mantras, loadedMantras);
    }
    // IndexedDB returns rows sorted by key, which would reorder mantras (and change the default selection). Sort by creation order instead.
    loadedMantras = [...loadedMantras].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
    const undoIds = (await getOne<{ key: string; value: string[] }>(STORES.meta, "undoStack"))?.value ?? [];
    const liveIds = new Set(records.filter((r) => r.deletedAt === null).map((r) => r.id));
    set({ status: "ready", records, mantras: loadedMantras, undoStack: undoIds.filter((id) => liveIds.has(id)), error: null });
  } catch {
    set({ status: "error", error: "storage" });
  }
}

export function findRecord(date: string, mantraId: string): JapRecord | undefined {
  return state.records.find((r) => r.date === date && r.mantraId === mantraId && r.deletedAt === null);
}

export type TapResult = { accepted: boolean; count: number; malaComplete: boolean };

// Adds one repetition. Returns whether the tap was accepted and whether it completed a mala.
export function tap(mantraId: string, date: string): TapResult {
  const now = Date.now();
  if (now - lastTapAt < MIN_TAP_GAP_MS) {
    return { accepted: false, count: findRecord(date, mantraId)?.count ?? 0, malaComplete: false };
  }
  lastTapAt = now;

  const existing = findRecord(date, mantraId);
  const updated: JapRecord = existing
    ? { ...existing, count: existing.count + 1, lastAt: now, updatedAt: now }
    : {
        id: crypto.randomUUID(),
        date,
        mantraId,
        count: 1,
        startedAt: now,
        lastAt: now,
        updatedAt: now,
        deletedAt: null,
      };

  const records = existing
    ? state.records.map((r) => (r.id === existing.id ? updated : r))
    : [...state.records, updated];
  const undoStack = [...state.undoStack, updated.id].slice(-UNDO_LIMIT);
  set({ records, undoStack });
  persistUndo(undoStack);

  enqueue(() => writeRecordWithOutbox(updated));

  return { accepted: true, count: updated.count, malaComplete: updated.count > 0 && updated.count % MALA_SIZE === 0 };
}

// Record change and its outbox entry share one transaction, so a change is never saved without being queued for sync.
function writeRecordWithOutbox(row: JapRecord) {
  return writeMany(STORES.records, [row], { store: STORES.outbox, rows: [outboxRow("records", row.id)] });
}

function writeMantraWithOutbox(row: Mantra) {
  return writeMany(STORES.mantras, [row], { store: STORES.outbox, rows: [outboxRow("mantras", row.id)] });
}

// Removes the most recent tap that still exists. Counts never go below zero.
export function undo(): boolean {
  const stack = [...state.undoStack];
  while (stack.length > 0) {
    const id = stack.pop() as string;
    const target = state.records.find((r) => r.id === id && r.deletedAt === null);
    if (!target || target.count === 0) continue;
    const updated: JapRecord = { ...target, count: target.count - 1, updatedAt: Date.now() };
    set({
      records: state.records.map((r) => (r.id === id ? updated : r)),
      undoStack: stack,
    });
    persistUndo(stack);
    enqueue(() => writeRecordWithOutbox(updated));
    return true;
  }
  set({ undoStack: stack });
  persistUndo(stack);
  return false;
}

// Resets today's count for one mantra. Lifetime history for other days is untouched.
export function resetCount(mantraId: string, date: string): void {
  const existing = findRecord(date, mantraId);
  if (!existing) return;
  const updated: JapRecord = { ...existing, count: 0, updatedAt: Date.now() };
  const undoStack = state.undoStack.filter((id) => id !== existing.id);
  set({
    records: state.records.map((r) => (r.id === existing.id ? updated : r)),
    undoStack,
  });
  persistUndo(undoStack);
  enqueue(() => writeRecordWithOutbox(updated));
}

export type NewMantraInput = { text: string; description: string };

export function addMantra(input: NewMantraInput): Mantra {
  const now = Date.now();
  const mantra: Mantra = {
    id: crypto.randomUUID(),
    text: input.text,
    description: input.description,
    isCustom: true,
    isFavourite: false,
    createdAt: now,
    updatedAt: now,
  };
  set({ mantras: [...state.mantras, mantra] });
  enqueue(() => writeMantraWithOutbox(mantra));
  return mantra;
}

export function toggleFavourite(id: string): void {
  const target = state.mantras.find((m) => m.id === id);
  if (!target) return;
  const updated: Mantra = { ...target, isFavourite: !target.isFavourite, updatedAt: Date.now() };
  set({ mantras: state.mantras.map((m) => (m.id === id ? updated : m)) });
  enqueue(() => writeMantraWithOutbox(updated));
}

// Deletes all Jap data on this device and restores the default mantras.
export async function resetLocalJapData(): Promise<void> {
  set({ status: "loading" });
  await writeChain;
  await clearStores([STORES.records, STORES.mantras, STORES.outbox, STORES.meta]);
  const mantras = seedDefaultMantras();
  await writeMany(STORES.mantras, mantras);
  set({ status: "ready", records: [], mantras, undoStack: [], error: null, pendingWrites: 0 });
}

// Used by the sync engine to remove rows that were soft-deleted on the server.
export async function removeLocalRecords(ids: string[]): Promise<void> {
  await deleteKeys(STORES.records, ids);
}

export function clearError(): void {
  set({ error: null });
}

// Applies rows pulled from the cloud. These are not queued again, which would otherwise cause an endless sync loop.
export async function applyRemoteRecords(incoming: JapRecord[]): Promise<void> {
  if (incoming.length === 0) return;
  const { merged, changed } = mergeRows(state.records, incoming);
  set({ records: merged });
  if (changed.length > 0) await writeMany(STORES.records, changed);
}

export async function applyRemoteMantras(incoming: Mantra[]): Promise<void> {
  if (incoming.length === 0) return;
  const { merged, changed } = mergeRows(state.mantras, incoming);
  set({ mantras: merged });
  if (changed.length > 0) await writeMany(STORES.mantras, changed);
}
