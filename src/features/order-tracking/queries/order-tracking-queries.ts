import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOrderDetail } from "../api/get-order-detail";
import { getOrderHistory } from "../api/get-order-history";
import { listOrders } from "../api/list-orders";
import { listSellers } from "../api/list-sellers";
import type { OrderListFilters } from "../types/order-tracking";

// Keyed by the session: the API answers each session with its user's orders
// and portfolio (RN-08). Every filter that changes the answer is in the key.
// No automatic retry: 403 and 404 are final. Each screen asks again when it
// opens (stale at once): the order screen (F05) may have changed the order,
// and the cached answer still shows meanwhile.

export function orderListQueryOptions(
  client: ApiClient,
  sessionKey: string,
  filters: OrderListFilters,
) {
  return queryOptions({
    queryKey: ["order-tracking", sessionKey, "list", filters],
    queryFn: () => listOrders(client, filters),
    retry: false,
    staleTime: 0,
  });
}

export function orderDetailQueryOptions(
  client: ApiClient,
  sessionKey: string,
  id: number,
) {
  return queryOptions({
    queryKey: ["order-tracking", sessionKey, "detail", id],
    queryFn: () => getOrderDetail(client, id),
    retry: false,
    staleTime: 0,
  });
}

export function orderHistoryQueryOptions(
  client: ApiClient,
  sessionKey: string,
  id: number,
) {
  return queryOptions({
    queryKey: ["order-tracking", sessionKey, "history", id],
    queryFn: () => getOrderHistory(client, id),
    retry: false,
    staleTime: 0,
  });
}

/** The sellers for the filter of Pedidos da equipe (task #36). */
export function orderSellersQueryOptions(
  client: ApiClient,
  sessionKey: string,
) {
  return queryOptions({
    queryKey: ["order-tracking", sessionKey, "sellers"],
    queryFn: () => listSellers(client),
    retry: false,
  });
}
