import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderSellersSchema } from "../types/order-tracking";
import type { OrderSeller } from "../types/order-tracking";

/** The users who created orders, for the seller filter (task #36). */
export async function listSellers(client: ApiClient): Promise<OrderSeller[]> {
  const result = await client.request("orders/sellers", {
    schema: orderSellersSchema,
  });
  return result.items;
}
