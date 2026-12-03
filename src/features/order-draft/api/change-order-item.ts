import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderDetailSchema } from "../types/order";
import type { OrderDetail } from "../types/order";

export function changeOrderItem(
  client: ApiClient,
  id: number,
  productCode: string,
  quantity: number,
): Promise<OrderDetail> {
  return client.request(
    `orders/${id}/items/${encodeURIComponent(productCode)}`,
    { method: "PATCH", body: { quantity }, schema: orderDetailSchema },
  );
}
