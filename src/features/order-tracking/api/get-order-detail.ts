import type { ApiClient } from "@/shared/lib/api/create-client";

import { trackedOrderDetailSchema } from "../types/order-tracking";
import type { TrackedOrderDetail } from "../types/order-tracking";

/** The order with items, creator, source, and whether the user may edit it. */
export function getOrderDetail(
  client: ApiClient,
  id: number,
): Promise<TrackedOrderDetail> {
  return client.request(`orders/${String(id)}`, {
    schema: trackedOrderDetailSchema,
  });
}
