import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderDetailSchema } from "../types/order";
import type { OrderDetail } from "../types/order";

/** Creates the seller's draft for the customer, or returns the open one. */
export function createOrder(
  client: ApiClient,
  customerCode: string,
): Promise<OrderDetail> {
  return client.request("orders", {
    method: "POST",
    body: { customerCode },
    schema: orderDetailSchema,
  });
}
