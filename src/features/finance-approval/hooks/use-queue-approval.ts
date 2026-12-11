import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { approvalFailure, approvalSuccess } from "../lib/finance-messages";
import type { ApprovalResult } from "../lib/finance-messages";
import { useApproveOrder, useRefreshOrders } from "../queries/finance-queries";
import type { Approval } from "../queries/finance-queries";

export type QueueNotice = {
  tone: "neutral" | "warning" | "error";
  text: string;
};

export type PriceReview = {
  orderId: number;
  outcome: Extract<ApprovalResult, { kind: "price-changed" }>["outcome"];
};

/**
 * Orchestrates the queue's decisions (F08, US-008): approves an order, opens
 * the price review when the ERP price changed, keeps the page message, and
 * reads the orders again after every outcome except the price review.
 */
export function useQueueApproval(client: ApiClient, sessionKey: string) {
  const approval = useApproveOrder(client);
  const refresh = useRefreshOrders(sessionKey);
  const [notice, setNotice] = useState<QueueNotice | null>(null);
  const [priceReview, setPriceReview] = useState<PriceReview | null>(null);

  function approve(request: Approval) {
    setNotice(null);
    approval.mutate(request, {
      onSuccess: (sent) => {
        setPriceReview(null);
        setNotice({
          tone: "neutral",
          text: approvalSuccess(request.orderId, sent.erpOrderNumber),
        });
        void refresh();
      },
      onError: (error) => {
        const result = approvalFailure(request.orderId, error);
        if (result.kind === "price-changed") {
          setPriceReview({ orderId: request.orderId, outcome: result.outcome });
          return;
        }
        setPriceReview(null);
        setNotice({ tone: result.tone, text: result.text });
        void refresh();
      },
    });
  }

  return {
    notice,
    /** The order whose approval is running, if any. */
    approvingId: approval.isPending ? approval.variables.orderId : null,
    /** An approval is running; the queue allows one at a time. */
    sending: approval.isPending,
    priceReview,
    approve: (orderId: number) => approve({ orderId }),
    confirmPrices: (review: PriceReview) =>
      approve({
        orderId: review.orderId,
        priceReviewId: review.outcome.priceReviewId,
      }),
    closePriceReview: () => setPriceReview(null),
    /** Shows a message from another decision, such as a refusal. */
    announce: (text: string) => setNotice({ tone: "neutral", text }),
  };
}
