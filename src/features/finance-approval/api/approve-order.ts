import type { ApiClient } from "@/shared/lib/api/create-client";
import { submittedOrderSchema } from "@/shared/lib/order-submission/order-submission";
import type { SubmittedOrder } from "@/shared/lib/order-submission/order-submission";

/**
 * Approves an order awaiting finance and sends it to the ERP in the same call
 * (F08, RN-03). The body is the F07 submission body: with `priceReviewId`, it
 * confirms exactly that price review.
 */
export function approveOrder(
  client: ApiClient,
  id: number,
  confirm?: { priceReviewId: string },
): Promise<SubmittedOrder> {
  return client.request(`orders/${String(id)}/finance-approval`, {
    method: "POST",
    body: confirm
      ? { confirmPrices: true, priceReviewId: confirm.priceReviewId }
      : {},
    schema: submittedOrderSchema,
  });
}
