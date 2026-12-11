import type { ApiClient } from "@/shared/lib/api/create-client";

import { submittedOrderSchema } from "@/shared/lib/order-submission/order-submission";
import type { SubmittedOrder } from "@/shared/lib/order-submission/order-submission";

/**
 * Sends the order to the ERP (US-007). With `priceReviewId`, it confirms
 * exactly that price review (RN-12). The API keeps one ERP order per portal
 * order (RN-07).
 */
export function submitOrder(
  client: ApiClient,
  id: number,
  confirm?: { priceReviewId: string },
): Promise<SubmittedOrder> {
  return client.request(`orders/${id}/submit`, {
    method: "POST",
    body: confirm
      ? { confirmPrices: true, priceReviewId: confirm.priceReviewId }
      : {},
    schema: submittedOrderSchema,
  });
}
