import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderDetailSchema } from "../types/order";
import type { OrderDetail } from "../types/order";

export function removeOrderItem(
  client: ApiClient,
  id: number,
  productCode: string,
): Promise<OrderDetail> {
  return client.request(
    `orders/${id}/items/${encodeURIComponent(productCode)}`,
    { method: "DELETE", schema: orderDetailSchema },
  );
}
