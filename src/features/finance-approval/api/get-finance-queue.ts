import type { ApiClient } from "@/shared/lib/api/create-client";

import { financeQueueSchema } from "../types/finance-approval";
import type { FinanceQueueItem } from "../types/finance-approval";

/** The orders awaiting finance, oldest forward first (F08, finance only). */
export async function getFinanceQueue(
  client: ApiClient,
): Promise<FinanceQueueItem[]> {
  const queue = await client.request("finance/queue", {
    schema: financeQueueSchema,
  });
  return queue.items;
}
