import { useReducer } from "react";

import { initialReview, reviewReducer } from "../lib/order-review";
import type { OrderProposal } from "../types/document";

/**
 * The corrections of an order proposal. They live in the screen only:
 * leaving the page drops them, and nothing is saved before confirmation
 * (RN-10, design D5). The caller keys the component by document id.
 */
export function useOrderReview(proposal: OrderProposal) {
  return useReducer(reviewReducer, proposal, initialReview);
}
