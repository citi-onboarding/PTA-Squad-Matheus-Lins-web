import type { ApiClient } from "@/shared/lib/api/create-client";

import { confirmedOrderSchema } from "../types/document";
import type { ConfirmedOrder, OrderConfirmation } from "../types/document";

/** Turns the corrected proposal into a Draft order (F19, US-019, RN-10). */
export function confirmOrder(
  client: ApiClient,
  id: number,
  confirmation: OrderConfirmation,
): Promise<ConfirmedOrder> {
  return client.request(`documents/${id}/order-draft`, {
    method: "POST",
    body: confirmation,
    schema: confirmedOrderSchema,
  });
}
