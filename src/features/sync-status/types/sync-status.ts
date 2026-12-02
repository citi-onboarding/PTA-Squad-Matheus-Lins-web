import { z } from "zod";

// Matches the backend `GET /sync/status` contract.
const entitySyncStatusSchema = z.object({
  lastSuccessAt: z.iso.datetime({ offset: true }).nullable(),
  lastAttemptAt: z.iso.datetime({ offset: true }).nullable(),
  lastResult: z.enum(["SUCCESS", "FAILURE", "RUNNING"]).nullable(),
});

export const syncStatusSchema = z.object({
  customers: entitySyncStatusSchema,
  products: entitySyncStatusSchema,
  receivables: entitySyncStatusSchema,
});

export type EntitySyncStatus = z.infer<typeof entitySyncStatusSchema>;
export type SyncResult = NonNullable<EntitySyncStatus["lastResult"]>;
export type SyncStatus = z.infer<typeof syncStatusSchema>;
