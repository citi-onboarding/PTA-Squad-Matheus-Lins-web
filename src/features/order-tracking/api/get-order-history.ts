import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderHistorySchema } from "../types/order-tracking";
import type { OrderHistoryEntry } from "../types/order-tracking";

/** The order's status changes, oldest first (RN-12). */
export async function getOrderHistory(
  client: ApiClient,
  id: number,
): Promise<OrderHistoryEntry[]> {
  const result = await client.request(`orders/${String(id)}/history`, {
    schema: orderHistorySchema,
  });
  return result.items;
}
