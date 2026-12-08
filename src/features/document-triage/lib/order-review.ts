/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
import type { OrderConfirmation, OrderProposal } from "../types/document";

/** One proposal item as the person is reviewing it (RN-10: screen only). */
export type ReviewItem = {
  productCode: string;
  quantity: string;
  removed: boolean;
};

export type ReviewAction =
  | { type: "edit"; index: number; productCode?: string; quantity?: string }
  | { type: "remove"; index: number }
  | { type: "restore"; index: number };

export type ItemProblem = {
  index: number;
  missingProductCode: boolean;
  missingQuantity: boolean;
};

export type Confirmation =
  | { ok: true; body: OrderConfirmation }
  | { ok: false; reason: "all-removed" }
  | { ok: false; reason: "items"; problems: ItemProblem[] };

/** The review as it starts: the proposal's codes and quantities, none removed. */
export function initialReview(_proposal: OrderProposal): ReviewItem[] {
  throw new Error("Not implemented");
}

/** Applies one correction, removal, or undo. */
export function reviewReducer(
  _items: ReviewItem[],
  _action: ReviewAction,
): ReviewItem[] {
  throw new Error("Not implemented");
}

/** The body to send, or why nothing can be sent yet. */
export function confirmationOf(_items: ReviewItem[]): Confirmation {
  throw new Error("Not implemented");
}
