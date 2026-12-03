import type { ApiClient } from "@/shared/lib/api/create-client";

import { orderDetailSchema } from "../types/order";
import type { OrderDetail } from "../types/order";

export function getOrder(client: ApiClient, id: number): Promise<OrderDetail> {
  return client.request(`orders/${id}`, { schema: orderDetailSchema });
}
