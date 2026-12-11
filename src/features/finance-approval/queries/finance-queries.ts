import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { approveOrder } from "../api/approve-order";
import { forwardToFinance } from "../api/forward-to-finance";
import { getFinanceQueue } from "../api/get-finance-queue";
import { getOrderProducts } from "../api/get-order-products";
import { refuseOrder } from "../api/refuse-order";

// Keyed by the session (RN-08). No automatic retry: 403 and 404 are final, and
// the queue is read again after every decision (design D5).

export function financeQueueQueryOptions(
  client: ApiClient,
  sessionKey: string,
) {
  return queryOptions({
    queryKey: ["finance-queue", sessionKey],
    queryFn: () => getFinanceQueue(client),
    retry: false,
    staleTime: 0,
  });
}

export function orderProductsQueryOptions(
  client: ApiClient,
  sessionKey: string,
  id: number,
) {
  return queryOptions({
    queryKey: ["finance-queue", sessionKey, "products", id],
    queryFn: () => getOrderProducts(client, id),
    retry: false,
  });
}

/**
 * Reads again every cached view a finance step changes: the queue, and the
 * order detail, history, and listings of `order-tracking` and `order-draft`.
 */
function useRefreshOrders(sessionKey: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [["finance-queue"], ["order-tracking"], ["orders"]].map(([prefix]) =>
        queryClient.invalidateQueries({ queryKey: [prefix, sessionKey] }),
      ),
    );
}

export function useForwardToFinance(
  client: ApiClient,
  sessionKey: string,
  orderId: number,
) {
  const refresh = useRefreshOrders(sessionKey);
  return useMutation({
    mutationFn: (justification: string) =>
      forwardToFinance(client, orderId, justification),
    networkMode: "always",
    onSettled: refresh,
  });
}

export type Approval = { orderId: number; priceReviewId?: string };

export function useApproveOrder(client: ApiClient, sessionKey: string) {
  const refresh = useRefreshOrders(sessionKey);
  return {
    refresh,
    mutation: useMutation({
      mutationFn: ({ orderId, priceReviewId }: Approval) =>
        approveOrder(
          client,
          orderId,
          priceReviewId === undefined ? undefined : { priceReviewId },
        ),
      networkMode: "always",
    }),
  };
}

export function useRefuseOrder(
  client: ApiClient,
  sessionKey: string,
  orderId: number,
) {
  const refresh = useRefreshOrders(sessionKey);
  return useMutation({
    mutationFn: (reason: string) => refuseOrder(client, orderId, reason),
    networkMode: "always",
    onSettled: refresh,
  });
}
