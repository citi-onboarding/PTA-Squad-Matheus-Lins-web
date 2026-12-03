import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderDetailSchema } from "../types/order";
import type { OrderDetail } from "../types/order";

/** Adds a product; the API sums a product already in the order. */
export function addOrderItem(
  client: ApiClient,
  id: number,
  productCode: string,
  quantity: number,
): Promise<OrderDetail> {
  return client.request(`orders/${id}/items`, {
    method: "POST",
    body: { productCode, quantity },
    schema: orderDetailSchema,
  });
}
