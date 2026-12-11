import type { ApiClient } from "@/shared/lib/api/create-client";

import { decidedOrderSchema } from "../types/finance-approval";
import type { DecidedOrder } from "../types/finance-approval";

/**
 * Forwards a CREDIT_BLOCKED order to finance with its justification (F08,
 * US-008). The API keeps it as the history note (RN-12).
 */
export function forwardToFinance(
  client: ApiClient,
  id: number,
  justification: string,
): Promise<DecidedOrder> {
  return client.request(`orders/${String(id)}/forward-to-finance`, {
    method: "POST",
    body: { justification },
    schema: decidedOrderSchema,
  });
}
