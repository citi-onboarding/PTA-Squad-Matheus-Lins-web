import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

const syncRunSchema = z.strictObject({
  type: z.literal("ERP_SYNC"),
  entity: z.string(),
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
  result: z.enum(["RUNNING", "SUCCESS", "FAILURE"]),
  itemsRead: z.number().int(),
  itemsRejected: z.number().int(),
  error: z.string().nullable(),
});

const syncHistorySchema = z.strictObject({
  items: z.array(syncRunSchema).max(50),
  page: z.number().int().positive(),
  pageSize: z.literal(50),
  totalItems: z.number().int().nonnegative(),
});

export type SyncRun = z.infer<typeof syncRunSchema>;

export function getSyncHistory(
  client: ApiClient,
  page: number,
  signal: AbortSignal,
) {
  return client.request("sync/runs", {
    schema: syncHistorySchema,
    params: { page },
    signal,
  });
}
