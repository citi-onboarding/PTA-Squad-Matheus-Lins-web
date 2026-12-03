import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { createOrder } from "../api/create-order";
import { orderQueryOptions } from "./order-queries";

/**
 * Opens the seller's order for a customer: one request per customer, which
 * creates the draft or returns the open DRAFT or CREDIT_BLOCKED order (US-005).
 * The answer seeds the order cache. `onOpened` runs in the `mutate` call's own
 * callback, which does not run after the page unmounts, so a seller who left is
 * never pulled back to the order (design D2).
 */
export function useOpenOrder(
  client: ApiClient,
  sessionKey: string,
  customerCode: string | null,
  onOpened: (orderId: number) => void,
) {
  const queryClient = useQueryClient();
  const open = useMutation({
    // Offline fails at once instead of waiting silently (design D3c).
    networkMode: "always",
    mutationFn: (code: string) => createOrder(client, code),
    onSuccess: (order) =>
      queryClient.setQueryData(
        orderQueryOptions(client, sessionKey, order.id).queryKey,
        order,
      ),
  });
  const { mutate } = open;

  function run(code: string) {
    mutate(code, { onSuccess: (order) => onOpened(order.id) });
  }

  const openOnce = useEffectEvent(run);
  // A repeated request would return the same order; one per customer is enough.
  const requested = useRef<string | null>(null);
  useEffect(() => {
    if (!customerCode || requested.current === customerCode) return;
    requested.current = customerCode;
    openOnce(customerCode);
  }, [customerCode]);

  return {
    error: open.error,
    retry: () => {
      if (customerCode) run(customerCode);
    },
  };
}
