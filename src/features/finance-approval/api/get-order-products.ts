import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderProductsSchema } from "../types/finance-approval";
import type { OrderProducts } from "../types/finance-approval";

/** The products of an order, read by finance to name them in the price dialog. */
export function getOrderProducts(
  client: ApiClient,
  id: number,
): Promise<OrderProducts> {
  return client.request(`orders/${String(id)}`, {
    schema: orderProductsSchema,
  });
}
