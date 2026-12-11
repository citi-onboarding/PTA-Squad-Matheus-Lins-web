import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderDetailSchema } from "../types/order";
import type { OrderDetail } from "../types/order";

/**
 * Cancels a DRAFT or CREDIT_BLOCKED order (task #38, RN-12). The reason, when
 * given, is kept as the history note.
 */
export function cancelOrder(
  client: ApiClient,
  id: number,
  reason: string,
): Promise<OrderDetail> {
  return client.request(`orders/${id}/cancel`, {
    method: "POST",
    body: reason === "" ? {} : { reason },
    schema: orderDetailSchema,
  });
}
