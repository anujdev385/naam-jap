// IndexedDB wrapper. Offline-first: all Jap data lives here on the device.
// No third-party library is used, to keep dependencies minimal.

const DB_NAME = "naamjap";
const DB_VERSION = 1;

export const STORES = {
  records: "records",
  mantras: "mantras",
  outbox: "outbox",
  meta: "meta",
} as const;

export type StoreName = (typeof STORES)[keyof typeof STORES];

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.records)) {
        const records = db.createObjectStore(STORES.records, { keyPath: "id" });
        records.createIndex("date", "date", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.mantras)) {
        db.createObjectStore(STORES.mantras, { keyPath: "id" });
      }
      // Outbox keys are "<table>:<id>", so repeated edits to one row coalesce into a single pending push.
      if (!db.objectStoreNames.contains(STORES.outbox)) {
        db.createObjectStore(STORES.outbox, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORES.meta)) {
        db.createObjectStore(STORES.meta, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDB();
  const tx = db.transaction(store, "readonly");
  return (await request(tx.objectStore(store).getAll())) as T[];
}

export async function getOne<T>(store: StoreName, key: string): Promise<T | undefined> {
  const db = await openDB();
  const tx = db.transaction(store, "readonly");
  return (await request(tx.objectStore(store).get(key))) as T | undefined;
}

// Writes several rows in one transaction, so a count and its outbox entry are saved together or not at all.
export async function writeMany(
  store: StoreName,
  rows: unknown[],
  extra?: { store: StoreName; rows: unknown[] },
): Promise<void> {
  const db = await openDB();
  const stores = extra ? [store, extra.store] : [store];
  const tx = db.transaction(stores, "readwrite");
  for (const row of rows) tx.objectStore(store).put(row);
  if (extra) for (const row of extra.rows) tx.objectStore(extra.store).put(row);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("transaction aborted"));
  });
}

export async function deleteKeys(store: StoreName, keys: string[]): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(store, "readwrite");
  for (const k of keys) tx.objectStore(store).delete(k);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearStores(stores: StoreName[]): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(stores, "readwrite");
  for (const s of stores) tx.objectStore(s).clear();
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
