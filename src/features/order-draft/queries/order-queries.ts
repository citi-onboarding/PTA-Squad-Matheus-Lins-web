import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useRef, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { addOrderItem } from "../api/add-order-item";
import { cancelOrder } from "../api/cancel-order";
import { changeOrderItem } from "../api/change-order-item";
import { getOrder } from "../api/get-order";
import { getOrderCustomer } from "../api/get-order-customer";
import { removeOrderItem } from "../api/remove-order-item";
import { searchProducts } from "../api/search-products";

// Keyed by the session: the API answers each session with its user's orders
// and portfolio (RN-08). No automatic retry: 403 and 404 are final.
export function orderQueryOptions(
  client: ApiClient,
  sessionKey: string,
  id: number,
) {
  return queryOptions({
    queryKey: ["orders", sessionKey, id],
    queryFn: () => getOrder(client, id),
    retry: false,
    // Offline fails at once instead of waiting silently (design D3c).
    networkMode: "always",
  });
}

export function productSearchQueryOptions(
  client: ApiClient,
  sessionKey: string,
  term: string,
) {
  return queryOptions({
    queryKey: ["products", sessionKey, term],
    queryFn: () => searchProducts(client, term),
    enabled: term !== "",
    retry: false,
    // Offline fails at once instead of waiting silently (design D3c).
    networkMode: "always",
  });
}

export function orderCustomerQueryOptions(
  client: ApiClient,
  sessionKey: string,
  code: string,
) {
  return queryOptions({
    queryKey: ["order-customers", sessionKey, code],
    queryFn: () => getOrderCustomer(client, code),
    retry: false,
    // Offline fails at once instead of waiting silently (design D3c).
    networkMode: "always",
  });
}

export type OrderChange =
  | { kind: "add"; productCode: string; repeated: boolean }
  | { kind: "change"; productCode: string; quantity: number }
  | { kind: "remove"; productCode: string };

/**
 * Sends the item changes of one order (US-005), in one queue per order: a
 * change is sent only after the previous one is answered, so a late answer
 * never overwrites a newer one (design D3). Every answer is the whole order,
 * written into its cache entry, so the screen never waits for a second GET.
 * Each outcome is reported to the caller; `waiting` counts the changes not
 * answered yet, and `onIdle` reports when the last one is answered.
 */
export function useOrderChanges(
  client: ApiClient,
  sessionKey: string,
  orderId: number,
  events: {
    onSaved: (change: OrderChange) => void;
    onFailed: (change: OrderChange, error: Error) => void;
    onIdle?: () => void;
  },
) {
  const queryClient = useQueryClient();
  const { queryKey } = orderQueryOptions(client, sessionKey, orderId);
  const [waiting, setWaiting] = useState(0);
  // The same count, read at once by `isIdle` and `onSettled` (no render wait).
  const unanswered = useRef(0);
  const mutation = useMutation({
    scope: { id: `order-${orderId}` },
    networkMode: "always",
    mutationFn: (change: OrderChange) => {
      if (change.kind === "add")
        return addOrderItem(client, orderId, change.productCode, 1);
      if (change.kind === "change")
        return changeOrderItem(
          client,
          orderId,
          change.productCode,
          change.quantity,
        );
      return removeOrderItem(client, orderId, change.productCode);
    },
    onSuccess: (saved, change) => {
      queryClient.setQueryData(queryKey, saved);
      events.onSaved(change);
    },
    onError: (error, change) => events.onFailed(change, error),
    onSettled: () => {
      setWaiting((count) => count - 1);
      unanswered.current -= 1;
      if (unanswered.current === 0) events.onIdle?.();
    },
  });

  return {
    send(change: OrderChange) {
      setWaiting((count) => count + 1);
      unanswered.current += 1;
      mutation.mutate(change);
    },
    waiting,
    isIdle: () => unanswered.current === 0,
  };
}

/**
 * Cancels the order (task #38) and refreshes every cached view of the orders
 * of this session: the builder, the detail, its history, and the listing.
 */
export function useCancelOrder(
  client: ApiClient,
  sessionKey: string,
  orderId: number,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => cancelOrder(client, orderId, reason),
    networkMode: "always",
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders", sessionKey] }),
        queryClient.invalidateQueries({
          queryKey: ["order-tracking", sessionKey],
        }),
      ]);
    },
  });
}
