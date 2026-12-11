import type { ApiClient } from "@/shared/lib/api/create-client";

import { decidedOrderSchema } from "../types/finance-approval";
import type { DecidedOrder } from "../types/finance-approval";

/** Refuses an order awaiting finance with a reason; REJECTED is final (F08). */
export function refuseOrder(
  client: ApiClient,
  id: number,
  reason: string,
): Promise<DecidedOrder> {
  return client.request(`orders/${String(id)}/finance-refusal`, {
    method: "POST",
    body: { reason },
    schema: decidedOrderSchema,
  });
}
