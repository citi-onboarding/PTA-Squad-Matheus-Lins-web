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
export function initialReview(proposal: OrderProposal): ReviewItem[] {
  return proposal.items.map((item) => ({
    productCode: item.productCode ?? "",
    quantity: item.quantity === null ? "" : String(item.quantity),
    removed: false,
  }));
}

/** Applies one correction, removal, or undo. */
export function reviewReducer(
  items: ReviewItem[],
  action: ReviewAction,
): ReviewItem[] {
  return items.map((item, index) => {
    if (index !== action.index) return item;
    switch (action.type) {
      case "edit":
        return {
          ...item,
          productCode: action.productCode ?? item.productCode,
          quantity: action.quantity ?? item.quantity,
        };
      case "remove":
        return { ...item, removed: true };
      case "restore":
        return { ...item, removed: false };
    }
  });
}

/** A positive whole number, as typed. */
const quantityOf = (text: string) =>
  /^\d+$/.test(text.trim()) && Number(text) > 0 ? Number(text) : null;

/** The body to send, or why nothing can be sent yet. */
export function confirmationOf(items: ReviewItem[]): Confirmation {
  const kept = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => !item.removed);
  if (kept.length === 0) return { ok: false, reason: "all-removed" };

  const problems = kept
    .map(({ item, index }) => ({
      index,
      missingProductCode: item.productCode.trim() === "",
      missingQuantity: quantityOf(item.quantity) === null,
    }))
    .filter((problem) => problem.missingProductCode || problem.missingQuantity);
  if (problems.length > 0) return { ok: false, reason: "items", problems };

  return {
    ok: true,
    body: {
      items: kept.map(({ item }) => ({
        productCode: item.productCode.trim(),
        quantity: quantityOf(item.quantity),
      })),
    },
  };
}

/** The alerts shown on one item: the printed price differs (US-019). */
export function itemAlertsOf(
  proposal: OrderProposal,
  productCode: string | null,
): string[] {
  if (productCode === null) return [];
  return proposal.alerts
    .filter(
      (alert) =>
        alert.kind === "PRICE_DIFFERS" && alert.productCode === productCode,
    )
    .map((alert) => alert.message);
}
