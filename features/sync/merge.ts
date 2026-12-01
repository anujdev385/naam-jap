// Last-write-wins merge by updatedAt. Rows are identified by id, so repeated pulls never create duplicates.

export type Versioned = { id: string; updatedAt: number };

// Returns true when the incoming row should replace the local one.
export function shouldAcceptRemote(local: Versioned | undefined, remote: Versioned): boolean {
  if (!local) return true;
  return remote.updatedAt > local.updatedAt;
}

// Merges remote rows into the local list. Local rows with newer edits are kept.
export function mergeRows<T extends Versioned>(local: T[], remote: T[]): { merged: T[]; changed: T[] } {
  const byId = new Map(local.map((row) => [row.id, row]));
  const changed: T[] = [];
  for (const row of remote) {
    if (shouldAcceptRemote(byId.get(row.id), row)) {
      byId.set(row.id, row);
      changed.push(row);
    }
  }
  return { merged: [...byId.values()], changed };
}
