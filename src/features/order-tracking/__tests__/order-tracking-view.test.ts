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

  // F08 / US-008 finance statuses (design D6, DESIGN.md order mapping).
  it.each([
    ["AWAITING_FINANCE", "Aguardando financeiro", "warning"],
    ["APPROVED", "Aprovado", "info"],
    ["REJECTED", "Recusado", "error"],
  ] as const)(
    "shows the finance status %s as %s (%s)",
    (status, label, tone) => {
      expect(orderStatusView(status)).toEqual({ label, tone });
    },
  );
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
