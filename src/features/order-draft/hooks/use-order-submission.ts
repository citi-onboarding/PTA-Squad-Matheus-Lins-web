import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { submitOrder } from "../api/submit-order";
import { submissionOutcome } from "@/shared/lib/order-submission/submission-outcome";
import type { SubmissionOutcome } from "@/shared/lib/order-submission/submission-outcome";
import { orderQueryOptions } from "../queries/order-queries";

type Attempt = { priceReviewId?: string; retry?: boolean };

/**
 * Sends one order to the ERP and keeps the outcome on screen (F07, US-007).
 * A failed retry, or a conflict, marks the order stuck: the screen then never
 * suggests building it again (RN-07).
 */
export function useOrderSubmission(
  client: ApiClient,
  sessionKey: string,
  orderId: number,
  onSent: (erpOrderNumber: number) => void,
) {
  const queryClient = useQueryClient();
  const { queryKey } = orderQueryOptions(client, sessionKey, orderId);
  const [outcome, setOutcome] = useState<SubmissionOutcome | null>(null);
  const [stuck, setStuck] = useState(false);
  // Blocks a second click before the button re-renders disabled.
  const inFlight = useRef(false);

  const mutation = useMutation({
    networkMode: "always",
    mutationFn: (attempt: Attempt) =>
      submitOrder(
        client,
        orderId,
        attempt.priceReviewId
          ? { priceReviewId: attempt.priceReviewId }
          : undefined,
      ),
    onSuccess: (sent) => {
      void queryClient.invalidateQueries({ queryKey });
      onSent(sent.erpOrderNumber);
    },
    onError: (error, attempt) => {
      const next = submissionOutcome(error);
      if (next.kind === "conflict" || (next.kind === "error" && attempt.retry))
        setStuck(true);
      setOutcome(next);
      // The API may have moved the order (blocked, refused, error); read it.
      if (next.kind !== "forbidden")
        void queryClient.invalidateQueries({ queryKey });
    },
    onSettled: () => {
      inFlight.current = false;
    },
  });

  function run(attempt: Attempt) {
    if (inFlight.current) return;
    inFlight.current = true;
    setOutcome(null);
    mutation.mutate(attempt);
  }

  return {
    sending: mutation.isPending,
    outcome,
    stuck,
    send: () => run({}),
    confirmPrices: (priceReviewId: string) => run({ priceReviewId }),
    retry: () => run({ retry: true }),
    dismiss: () => setOutcome(null),
  };
}

export type OrderSubmission = ReturnType<typeof useOrderSubmission>;
