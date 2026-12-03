import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderCustomerSchema } from "../types/order";
import type { OrderCustomer } from "../types/order";

/** The customer's name and code for the screen title. */
export function getOrderCustomer(
  client: ApiClient,
  code: string,
): Promise<OrderCustomer> {
  return client.request(`customers/${encodeURIComponent(code)}`, {
    schema: orderCustomerSchema,
  });
}
