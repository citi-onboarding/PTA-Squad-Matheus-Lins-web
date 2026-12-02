import { describe, expect, it } from "vitest";

import {
  creditUsagePercent,
  orderRestriction,
  statusLabel,
  statusTone,
} from "../lib/customer-view";

describe("F04 / US-004 / RN-02 customer view rules", () => {
  it.each([
    ["ACTIVE", "Ativo", "success"],
    ["BLOCKED", "Bloqueado", "error"],
    ["INACTIVE", "Inativo", "neutral"],
  ] as const)("shows %s as %s", (status, label, tone) => {
    expect(statusLabel(status)).toBe(label);
    expect(statusTone(status)).toBe(tone);
  });

  it("lets only an active customer order and explains the others", () => {
    expect(orderRestriction("ACTIVE")).toBeNull();
    expect(orderRestriction("BLOCKED")).toBe(
      "Cliente bloqueado: novos pedidos não são permitidos.",
    );
    expect(orderRestriction("INACTIVE")).toBe(
      "Cliente inativo: novos pedidos não são permitidos.",
    );
  });

  it("computes the share of the limit used by open and overdue amounts (RN-01)", () => {
    expect(
      creditUsagePercent({
        creditLimitCents: 1_000_000,
        openAmountCents: 500_000,
        overdueAmountCents: 250_000,
      }),
    ).toBe(75);
  });

  it("shows the real usage above 100%, never capped (DESIGN.md)", () => {
    expect(
      creditUsagePercent({
        creditLimitCents: 1_000_000,
        openAmountCents: 900_000,
        overdueAmountCents: 300_000,
      }),
    ).toBe(120);
  });

  it("reports no percentage for a zero limit with debt, and 0 without debt", () => {
    expect(
      creditUsagePercent({
        creditLimitCents: 0,
        openAmountCents: 1,
        overdueAmountCents: 0,
      }),
    ).toBeNull();
    expect(
      creditUsagePercent({
        creditLimitCents: 0,
        openAmountCents: 0,
        overdueAmountCents: 0,
      }),
    ).toBe(0);
  });
});
