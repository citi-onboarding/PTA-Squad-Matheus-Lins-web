import { describe, expect, it } from "vitest";

import { summarizeSync } from "../lib/sync-summary";
import type { EntitySyncStatus } from "../types/sync-status";

const ok = (lastSuccessAt: string): EntitySyncStatus => ({
  lastSuccessAt,
  lastAttemptAt: lastSuccessAt,
  lastResult: "SUCCESS",
});

describe("F04 / US-002 sync summary", () => {
  it("uses the oldest successful sync of customers, products, and receivables", () => {
    expect(
      summarizeSync({
        customers: ok("2026-11-30T18:00:00.000Z"),
        products: ok("2026-11-30T17:00:00.000Z"),
        receivables: ok("2026-11-30T18:30:00.000Z"),
      }),
    ).toEqual({
      state: "synced",
      dataAt: Date.parse("2026-11-30T17:00:00.000Z"),
      erpDown: false,
    });
  });

  it("reports never synchronized when any entity has no success", () => {
    expect(
      summarizeSync({
        customers: ok("2026-11-30T18:00:00.000Z"),
        products: {
          lastSuccessAt: null,
          lastAttemptAt: null,
          lastResult: null,
        },
        receivables: ok("2026-11-30T18:30:00.000Z"),
      }),
    ).toEqual({ state: "never", dataAt: null, erpDown: false });
  });

  it("reports the ERP down when the latest attempt of any entity failed", () => {
    expect(
      summarizeSync({
        customers: {
          lastSuccessAt: "2026-11-30T17:00:00.000Z",
          lastAttemptAt: "2026-11-30T18:00:00.000Z",
          lastResult: "FAILURE",
        },
        products: ok("2026-11-30T17:30:00.000Z"),
        receivables: ok("2026-11-30T17:30:00.000Z"),
      }),
    ).toMatchObject({ state: "synced", erpDown: true });
  });
});
