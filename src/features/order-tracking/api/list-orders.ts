import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderListSchema } from "../types/order-tracking";
import type { OrderListFilters, OrderSummary } from "../types/order-tracking";

/** The orders the user may list, newest first (backend F09). */
export async function listOrders(
  client: ApiClient,
  filters: OrderListFilters,
): Promise<OrderSummary[]> {
  const result = await client.request("orders", {
    schema: orderListSchema,
    params: filters,
  });
  return result.items;
}
