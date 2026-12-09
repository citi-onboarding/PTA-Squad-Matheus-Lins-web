import { describe, expect, it } from "vitest";

import {
  confirmationOf,
  initialReview,
  itemAlertsOf,
  reviewReducer,
} from "../lib/order-review";
import type { ReviewItem } from "../lib/order-review";
import type { OrderProposal } from "../types/document";
import { orderProposal } from "./document-fixtures";

const start = () => initialReview(orderProposal);

describe("F19 / US-019 reviewing the order proposal (RN-10)", () => {
  it("starts from the proposal's codes and quantities, nothing removed", () => {
    expect(start()).toEqual([
      { productCode: "P-100", quantity: "10", removed: false },
      { productCode: "", quantity: "1", removed: false },
    ]);
  });

  it("starts a missing quantity blank", () => {
    const proposal = {
      ...orderProposal,
      items: [{ ...orderProposal.items[0], quantity: null }],
    };

    expect(initialReview(proposal)).toEqual([
      { productCode: "P-100", quantity: "", removed: false },
    ]);
  });

  it("corrects one item's code and quantity without touching the others", () => {
    const before = start();
    const after = reviewReducer(
      reviewReducer(before, { type: "edit", index: 1, productCode: "FR-01" }),
      { type: "edit", index: 1, quantity: "2" },
    );

    expect(after).toEqual([
      { productCode: "P-100", quantity: "10", removed: false },
      { productCode: "FR-01", quantity: "2", removed: false },
    ]);
    expect(before[1]).toEqual({
      productCode: "",
      quantity: "1",
      removed: false,
    });
  });

  it("removes an item and restores it with Desfazer", () => {
    const removed = reviewReducer(start(), { type: "remove", index: 1 });
    expect(removed[1]).toEqual({
      productCode: "",
      quantity: "1",
      removed: true,
    });

    const restored = reviewReducer(removed, { type: "restore", index: 1 });
    expect(restored).toEqual(start());
  });

  it("keeps the corrections of a removed item when it is restored", () => {
    const edited = reviewReducer(start(), {
      type: "edit",
      index: 1,
      productCode: "FR-01",
    });
    const restored = reviewReducer(
      reviewReducer(edited, { type: "remove", index: 1 }),
      { type: "restore", index: 1 },
    );

    expect(restored[1]).toEqual({
      productCode: "FR-01",
      quantity: "1",
      removed: false,
    });
  });
});

describe("F19 / US-019 confirming the reviewed order", () => {
  const items = (...list: Partial<ReviewItem>[]): ReviewItem[] =>
    list.map((item) => ({
      productCode: "P-100",
      quantity: "10",
      removed: false,
      ...item,
    }));

  it("sends the kept items as corrected, trimmed, in the proposal order", () => {
    expect(
      confirmationOf(
        items(
          { productCode: " P-100 ", quantity: "12" },
          { productCode: "FR-01", removed: true },
          { productCode: "P-200", quantity: "3" },
        ),
      ),
    ).toEqual({
      ok: true,
      body: {
        items: [
          { productCode: "P-100", quantity: 12 },
          { productCode: "P-200", quantity: 3 },
        ],
      },
    });
  });

  it("blocks a kept item without a product code", () => {
    expect(confirmationOf(items({}, { productCode: "  " }))).toEqual({
      ok: false,
      reason: "items",
      problems: [
        { index: 1, missingProductCode: true, missingQuantity: false },
      ],
    });
  });

  it.each(["", "0", "-2", "1,5", "2.5", "abc"])(
    "blocks the quantity %j: not a positive whole number",
    (quantity) => {
      expect(confirmationOf(items({ quantity }))).toEqual({
        ok: false,
        reason: "items",
        problems: [
          { index: 0, missingProductCode: false, missingQuantity: true },
        ],
      });
    },
  );

  it("ignores the problems of a removed item", () => {
    expect(
      confirmationOf(
        items({}, { productCode: "", quantity: "", removed: true }),
      ),
    ).toEqual({
      ok: true,
      body: { items: [{ productCode: "P-100", quantity: 10 }] },
    });
  });

  it("blocks when every item was removed", () => {
    expect(confirmationOf(items({ removed: true }, { removed: true }))).toEqual(
      { ok: false, reason: "all-removed" },
    );
  });
});

describe("F19 / US-019 alerts on an item", () => {
  const proposal: OrderProposal = {
    ...orderProposal,
    alerts: [
      {
        kind: "CUSTOMER_NOT_ACTIVE",
        message: "O cliente não está ativo no ERP.",
        productCode: null,
      },
      {
        kind: "PRICE_DIFFERS",
        message:
          "O preço impresso de P-100 difere do preço do ERP; vale o preço do ERP.",
        productCode: "P-100",
      },
      {
        kind: "PRODUCT_INACTIVE",
        message: "O produto P-100 está inativo no ERP.",
        productCode: "P-100",
      },
      {
        kind: "PRICE_DIFFERS",
        message:
          "O preço impresso de P-200 difere do preço do ERP; vale o preço do ERP.",
        productCode: "P-200",
      },
    ],
  };

  it("shows on an item the price alert of its product", () => {
    expect(itemAlertsOf(proposal, "P-100")).toEqual([
      "O preço impresso de P-100 difere do preço do ERP; vale o preço do ERP.",
    ]);
  });

  it("shows nothing on an item without a product or without a price alert", () => {
    expect(itemAlertsOf(proposal, null)).toEqual([]);
    expect(itemAlertsOf(proposal, "P-300")).toEqual([]);
  });
});
