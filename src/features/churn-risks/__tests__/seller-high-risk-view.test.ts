import { describe, expect, it } from "vitest";

import {
  HIGH_RISK_PREVIEW_SIZE,
  expandLabel,
  highRiskBlockState,
  previewItems,
} from "../lib/churn-risk-view";
import type { ChurnRiskItem } from "../types/churn-risk";

const item = (customerCode: string, band: ChurnRiskItem["band"] = "HIGH") =>
  ({
    customerCode,
    customerName: `Cliente ${customerCode}`,
    segment: "Instaladora",
    seller: { code: "V01", name: "Patrícia Lins" },
    band,
    probability: 0.9,
    mainReason: "Sem compras há 120 dias",
    calculatedAt: "2026-12-01T09:00:00.000Z",
    lastPurchaseAt: null,
    revenueLast12MonthsCents: 0,
    lastContact: null,
  }) satisfies ChurnRiskItem;

const items = (count: number, band: ChurnRiskItem["band"] = "HIGH") =>
  Array.from({ length: count }, (_, index) =>
    item(`C${String(index + 1).padStart(4, "0")}`, band),
  );

const codes = (list: readonly ChurnRiskItem[]) =>
  list.map((entry) => entry.customerCode);

describe("F28 / US-028 high-risk preview of five", () => {
  it("shows five customers at first", () => {
    expect(HIGH_RISK_PREVIEW_SIZE).toBe(5);
  });

  it("keeps the first five, in the API's order, while collapsed", () => {
    expect(codes(previewItems(items(7), false))).toEqual([
      "C0001",
      "C0002",
      "C0003",
      "C0004",
      "C0005",
    ]);
  });

  it("keeps every customer once expanded", () => {
    expect(codes(previewItems(items(7), true))).toEqual(codes(items(7)));
  });

  it("keeps fewer than five as they are", () => {
    expect(codes(previewItems(items(3), false))).toEqual(codes(items(3)));
  });
});

describe("F28 / US-028 Ver todos and Mostrar menos", () => {
  it("offers Ver todos with the total while collapsed", () => {
    expect(expandLabel(7, false)).toBe("Ver todos (7)");
  });

  it("offers Mostrar menos once expanded", () => {
    expect(expandLabel(7, true)).toBe("Mostrar menos");
  });

  it.each([0, 1, 5])("offers no control for %i customers", (total) => {
    expect(expandLabel(total, false)).toBeUndefined();
  });
});

describe("F28 / US-028 block state from the band answers", () => {
  it("lists the customers when the high band has any", () => {
    expect(
      highRiskBlockState({ high: items(3), medium: "pending", low: "pending" }),
    ).toBe("list");
  });

  it("waits while the high band loads", () => {
    expect(
      highRiskBlockState({
        high: "pending",
        medium: "pending",
        low: "pending",
      }),
    ).toBe("loading");
  });

  it("waits for the medium band when the high band is empty", () => {
    expect(
      highRiskBlockState({ high: [], medium: "pending", low: "pending" }),
    ).toBe("loading");
  });

  it("waits for the low band when the high and medium bands are empty", () => {
    expect(highRiskBlockState({ high: [], medium: [], low: "pending" })).toBe(
      "loading",
    );
  });

  it("reports no high risk when the medium band has customers", () => {
    expect(
      highRiskBlockState({
        high: [],
        medium: items(2, "MEDIUM"),
        low: "pending",
      }),
    ).toBe("empty");
  });

  it("reports no high risk when only the low band has customers", () => {
    expect(
      highRiskBlockState({ high: [], medium: [], low: items(4, "LOW") }),
    ).toBe("empty");
  });

  it("hides the block when the three bands are empty (no calculation)", () => {
    expect(highRiskBlockState({ high: [], medium: [], low: [] })).toBe(
      "hidden",
    );
  });

  it.each([
    ["high", { high: "error", medium: "pending", low: "pending" }],
    ["medium", { high: [], medium: "error", low: "pending" }],
    ["low", { high: [], medium: [], low: "error" }],
  ] as const)("fails when the %s band fails", (_band, answers) => {
    expect(highRiskBlockState(answers)).toBe("error");
  });
});
