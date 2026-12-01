import { describe, expect, it } from "vitest";
import { mergeRows, shouldAcceptRemote } from "./merge";
import { fromRemoteRecord, toRemoteRecord, type RemoteRecord } from "./mapping";
import type { JapRecord } from "@/lib/domain/types";

const base = (over: Partial<JapRecord> = {}): JapRecord => ({
  id: "r1",
  date: "2026-12-01",
  mantraId: "m1",
  count: 10,
  startedAt: 1_000,
  lastAt: 2_000,
  updatedAt: 5_000,
  deletedAt: null,
  ...over,
});

describe("last-write-wins merge", () => {
  it("accepts a remote row when there is no local copy", () => {
    expect(shouldAcceptRemote(undefined, { id: "x", updatedAt: 1 })).toBe(true);
  });

  it("keeps the local row when it was edited later", () => {
    const local = base({ count: 50, updatedAt: 9_000 });
    const remote = base({ count: 10, updatedAt: 5_000 });
    const { merged, changed } = mergeRows([local], [remote]);
    expect(merged).toEqual([local]);
    expect(changed).toHaveLength(0);
  });

  it("takes the remote row when it is newer", () => {
    const local = base({ count: 10, updatedAt: 5_000 });
    const remote = base({ count: 40, updatedAt: 8_000 });
    const { merged, changed } = mergeRows([local], [remote]);
    expect(merged[0].count).toBe(40);
    expect(changed).toEqual([remote]);
  });

  it("never duplicates an id when the same rows are pulled twice", () => {
    const remote = [base({ id: "same", updatedAt: 7_000 })];
    const first = mergeRows([], remote).merged;
    const second = mergeRows(first, remote).merged;
    expect(second).toHaveLength(1);
    expect(second[0].id).toBe("same");
  });

  it("adds rows that exist only on the server", () => {
    const { merged } = mergeRows([base({ id: "a" })], [base({ id: "b" })]);
    expect(merged.map((r) => r.id).sort()).toEqual(["a", "b"]);
  });
});

describe("row mapping", () => {
  it("round-trips a record through the remote shape without loss", () => {
    const local = base({ deletedAt: null });
    const remote = toRemoteRecord(local, "user-1");
    expect(remote.user_id).toBe("user-1");
    expect(remote.record_date).toBe("2026-12-01");
    expect(fromRemoteRecord(remote as RemoteRecord)).toEqual(local);
  });

  it("keeps soft deletes", () => {
    const local = base({ deletedAt: 9_999 });
    expect(fromRemoteRecord(toRemoteRecord(local, "u") as RemoteRecord).deletedAt).toBe(9_999);
  });
});
