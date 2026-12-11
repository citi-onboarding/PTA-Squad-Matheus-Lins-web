import { describe, expect, it } from "vitest";

import {
  erpNumberView,
  orderStatusView,
  sourceLabel,
} from "../lib/order-tracking-view";

describe("F09 / US-009 order status labels (DESIGN.md domain status mapping)", () => {
  it.each([
    ["DRAFT", "Rascunho", "neutral"],
    ["CREDIT_BLOCKED", "Bloqueado por crédito", "warning"],
    ["SUBMITTING", "Enviando", "info"],
    ["SENT_TO_ERP", "Enviado ao ERP", "success"],
    ["SUBMIT_ERROR", "Erro de envio", "error"],
  ] as const)("shows %s as %s (%s)", (status, label, tone) => {
    expect(orderStatusView(status)).toEqual({ label, tone });
  });

  // Task #36: the finance statuses have portal labels (DESIGN.md).
  it("labels the finance statuses", () => {
    expect(orderStatusView("AWAITING_FINANCE")).toEqual({
      label: "Aguardando financeiro",
      tone: "warning",
    });
    expect(orderStatusView("APPROVED")).toEqual({
      label: "Aprovado",
      tone: "info",
    });
    expect(orderStatusView("REJECTED")).toEqual({
      label: "Recusado",
      tone: "error",
    });
  });
});

describe("F09 / US-009 order source and ERP number", () => {
  it("names the source", () => {
    expect(sourceLabel("PORTAL")).toBe("Portal");
    expect(sourceLabel("PDF")).toBe("PDF");
  });

  it("shows the ERP number, or a dash with an accessible name when there is none", () => {
    expect(erpNumberView(98_123)).toEqual({
      text: "98123",
      label: "98123",
    });
    expect(erpNumberView(null)).toEqual({
      text: "—",
      label: "sem número do ERP",
    });
  });
});
