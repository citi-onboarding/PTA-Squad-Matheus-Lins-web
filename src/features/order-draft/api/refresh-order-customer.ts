import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderCustomerSchema } from "../types/order";
import type { OrderCustomer } from "../types/order";

/**
 * Reads the customer and its receivables again from the ERP, which recalculates
 * the available limit without sending the order (US-006, RN-01). Used before
 * the forward to finance (F08, design D8).
 */
export function refreshOrderCustomer(
  client: ApiClient,
  code: string,
): Promise<OrderCustomer> {
  return client.request(`customers/${encodeURIComponent(code)}/refresh`, {
    method: "POST",
    schema: orderCustomerSchema,
  });
}
