// Converts between local (camelCase, milliseconds) and remote (snake_case, ISO timestamps) rows.
import type { JapRecord, Mantra } from "@/lib/domain/types";

export type RemoteRecord = {
  user_id: string;
  id: string;
  mantra_id: string;
  record_date: string;
  count: number;
  started_at: string | null;
  last_at: string | null;
  updated_at: string;
  deleted_at: string | null;
};

export type RemoteMantra = {
  user_id: string;
  id: string;
  text: string;
  description: string;
  description_hi: string | null;
  is_custom: boolean;
  is_favourite: boolean;
  created_at: string;
  updated_at: string;
};

const toIso = (ms: number | null) => (ms === null ? null : new Date(ms).toISOString());
const toMs = (iso: string | null) => (iso === null ? null : Date.parse(iso));

export function toRemoteRecord(r: JapRecord, userId: string): RemoteRecord {
  return {
    user_id: userId,
    id: r.id,
    mantra_id: r.mantraId,
    record_date: r.date,
    count: r.count,
    started_at: toIso(r.startedAt),
    last_at: toIso(r.lastAt),
    updated_at: new Date(r.updatedAt).toISOString(),
    deleted_at: toIso(r.deletedAt),
  };
}

export function fromRemoteRecord(row: RemoteRecord): JapRecord {
  return {
    id: row.id,
    mantraId: row.mantra_id,
    date: row.record_date,
    count: row.count,
    startedAt: toMs(row.started_at),
    lastAt: toMs(row.last_at),
    updatedAt: Date.parse(row.updated_at),
    deletedAt: toMs(row.deleted_at),
  };
}

export function toRemoteMantra(m: Mantra, userId: string): RemoteMantra {
  return {
    user_id: userId,
    id: m.id,
    text: m.text,
    description: m.description,
    description_hi: m.descriptionHi ?? null,
    is_custom: m.isCustom,
    is_favourite: m.isFavourite,
    created_at: new Date(m.createdAt).toISOString(),
    updated_at: new Date(m.updatedAt).toISOString(),
  };
}

export function fromRemoteMantra(row: RemoteMantra): Mantra {
  return {
    id: row.id,
    text: row.text,
    description: row.description,
    descriptionHi: row.description_hi ?? undefined,
    isCustom: row.is_custom,
    isFavourite: row.is_favourite,
    createdAt: Date.parse(row.created_at),
    updatedAt: Date.parse(row.updated_at),
  };
}
