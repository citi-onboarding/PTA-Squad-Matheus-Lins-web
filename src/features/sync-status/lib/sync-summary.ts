import { parseAbsolute } from "@/shared/lib/datetime";

import type { SyncStatus } from "../types/sync-status";

export type SyncSummary =
  | { state: "synced"; dataAt: number; erpDown: boolean }
  | { state: "never"; dataAt: null; erpDown: boolean };

/**
 * The screen's data is as old as the oldest successful sync of customers,
 * products, and receivables (US-002). The ERP is down when the latest attempt
 * of any of them failed.
 */
export function summarizeSync(status: SyncStatus): SyncSummary {
  const entities = [status.customers, status.products, status.receivables];
  const erpDown = entities.some((entity) => entity.lastResult === "FAILURE");
  const successes = entities
    .map((entity) => entity.lastSuccessAt)
    .filter((at): at is string => at !== null);

  if (successes.length < entities.length)
    return { state: "never", dataAt: null, erpDown };

  const dataAt = Math.min(...successes.map(parseAbsolute));
  return { state: "synced", dataAt, erpDown };
}
