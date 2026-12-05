import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";

import {
  changeErrorMessage,
  isEditable,
  isRepeatedAdd,
  openCustomerError,
  openOrderError,
  parseQuantity,
  refusesAdd,
  saveLine,
  sumNotice,
  usagePercent,
} from "../lib/order-view";
import type { OrderDetail } from "../types/order";

const order: OrderDetail = {
  id: 42,
  customerCode: "C0016",
  status: "DRAFT",
  items: [],
  totalCents: 189_900,
  availableLimitCents: 250_000,
  excessCents: 0,
  updatedAt: "2026-12-02T15:08:00.000Z",
  canEdit: true,
};

const apiError = (status: number) =>
  new ApiError("failed", { status, url: "/orders/42", body: { status } });

describe("F05 / US-005 order view rules", () => {
  it.each([
    ["1", 1],
    ["9999", 9999],
    [" 12 ", 12],
    ["0", null],
    ["10000", null],
    ["2,5", null],
    ["-3", null],
    ["", null],
    ["abc", null],
  ])("reads the quantity %j as %s", (text, quantity) => {
    expect(parseQuantity(text)).toBe(quantity);
  });

  it("shows the draft save line in Recife time", () => {
    expect(saveLine(order)).toBe("Rascunho #42 salvo automaticamente às 12:08");
  });

  it("shows the credit-blocked save line (US-006)", () => {
    expect(saveLine({ ...order, status: "CREDIT_BLOCKED" })).toBe(
      "Pedido #42 bloqueado por limite · salvo às 12:08",
    );
  });

  it("computes the usage of the available limit, full when there is none", () => {
    expect(usagePercent(order)).toBe(76);
    expect(usagePercent({ ...order, availableLimitCents: 0 })).toBe(100);
    expect(usagePercent({ ...order, availableLimitCents: -5_000 })).toBe(100);
  });

  it("allows changes only to DRAFT and CREDIT_BLOCKED orders", () => {
    expect(isEditable("DRAFT")).toBe(true);
    expect(isEditable("CREDIT_BLOCKED")).toBe(true);
    expect(isEditable("SENT_TO_ERP")).toBe(false);
    expect(isEditable("AWAITING_FINANCE")).toBe(false);
  });

  it("maps a failed change to its message and leaves 401 to the session rule", () => {
    expect(changeErrorMessage(apiError(400))).toBe(
      "A quantidade de uma linha vai até 9999.",
    );
    expect(changeErrorMessage(apiError(401))).toBeUndefined();
    expect(changeErrorMessage(apiError(500))).toBe(
      "Não foi possível salvar a alteração. Confira a conexão e tente de novo.",
    );
    expect(changeErrorMessage(new TypeError("Failed to fetch"))).toBe(
      "Não foi possível salvar a alteração. Confira a conexão e tente de novo.",
    );
  });

  it("gives final reasons only for refusals that cannot be retried", () => {
    expect(openCustomerError(apiError(422))).toBe(
      "Este cliente não está ativo: novos pedidos não são permitidos.",
    );
    expect(openCustomerError(apiError(500))).toBeUndefined();
    expect(openOrderError(apiError(404))).toBe("Pedido não encontrado");
    expect(openOrderError(new Error("network"))).toBeUndefined();
  });

  const line = (productCode: string): OrderDetail["items"][number] => ({
    productCode,
    description: productCode,
    unit: "UN",
    quantity: 1,
    unitPriceCents: 100,
    subtotalCents: 100,
  });

  it("treats a product saved or still being added as repeated", () => {
    expect(isRepeatedAdd([line("P0101")], {}, "P0101")).toBe(true);
    expect(isRepeatedAdd([], { P0101: 1 }, "P0101")).toBe(true);
    expect(isRepeatedAdd([], { P0101: 0 }, "P0101")).toBe(false);
  });

  it("refuses a 51st item, counting new products still waiting (RN-06)", () => {
    const fortyNine = Array.from({ length: 49 }, (_, i) => line(`X${i}`));
    expect(refusesAdd(fortyNine, {}, "P0101")).toBe(false);
    expect(refusesAdd(fortyNine, { P0303: 1 }, "P0101")).toBe(true);
    expect(refusesAdd(fortyNine, { P0303: 1 }, "P0303")).toBe(false);
    expect(refusesAdd([...fortyNine, line("X49")], {}, "X0")).toBe(false);
  });

  it("writes the sum notice", () => {
    expect(sumNotice("P0101")).toBe(
      "P0101 já estava no pedido: quantidade somada",
    );
  });
});
