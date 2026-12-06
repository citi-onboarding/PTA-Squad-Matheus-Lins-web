import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import {
  BAND_FILTER_OPTIONS,
  bandFrom,
  bandView,
  calculatedText,
  contactConfirmation,
  contactErrorMessage,
  filterOptions,
  lastContactText,
  lastPurchaseText,
  noteError,
  sellerLabel,
} from "../lib/churn-risk-view";
import type { ChurnRiskItem } from "../types/churn-risk";

const item = (overrides: Partial<ChurnRiskItem>): ChurnRiskItem => ({
  customerCode: "C0016",
  customerName: "Instaladora Garanhuns Ltda",
  segment: "Instaladora",
  seller: { code: "V01", name: "Patrícia Lins" },
  band: "HIGH",
  probability: 0.91,
  mainReason: "Sem compras há 120 dias",
  calculatedAt: "2026-12-01T09:00:00.000Z",
  lastPurchaseAt: null,
  revenueLast12MonthsCents: 0,
  lastContact: null,
  ...overrides,
});

describe("F27 / US-027 churn band labels (DESIGN.md domain status mapping)", () => {
  it.each([
    ["HIGH", "Alto", "error"],
    ["MEDIUM", "Médio", "warning"],
    ["LOW", "Baixo", "neutral"],
  ] as const)("shows %s as %s (%s)", (band, label, tone) => {
    expect(bandView(band)).toEqual({ label, tone });
  });

  it("offers Alto e médio first, then each band", () => {
    expect(BAND_FILTER_OPTIONS).toEqual([
      { value: "", label: "Alto e médio" },
      { value: "HIGH", label: "Alto" },
      { value: "MEDIUM", label: "Médio" },
      { value: "LOW", label: "Baixo" },
    ]);
  });

  it("reads a band from the address and falls back to Alto e médio", () => {
    expect(bandFrom("LOW")).toBe("LOW");
    expect(bandFrom("HIGH")).toBe("HIGH");
    expect(bandFrom("CRITICAL")).toBeUndefined();
    expect(bandFrom(null)).toBeUndefined();
  });
});

describe("F27 / US-027 list item display (RN-13, America/Recife)", () => {
  it("names the seller with the code, or only the code without a user", () => {
    expect(sellerLabel({ code: "V01", name: "Patrícia Lins" })).toBe(
      "Patrícia Lins (V01)",
    );
    expect(sellerLabel({ code: "V02", name: null })).toBe("V02");
  });

  it("names the seller once when the ERP uses the name as the code", () => {
    expect(sellerLabel({ code: "Patrícia Lins", name: "Patrícia Lins" })).toBe(
      "Patrícia Lins",
    );
  });

  it("shows the last purchase date in Recife, or Sem compras", () => {
    // 02:00Z is still the previous day in Recife (UTC-3).
    expect(lastPurchaseText("2026-08-04T02:00:00.000Z")).toBe("03/08/2026");
    expect(lastPurchaseText(null)).toBe("Sem compras");
  });

  it("shows the last contact time and author, or Sem contato registrado", () => {
    expect(
      lastContactText({
        contactedAt: "2026-12-04T17:30:00.000Z",
        user: { id: 1, name: "Patrícia Lins" },
        note: null,
      }),
    ).toBe("04/12/2026 às 14:30 · Patrícia Lins");
    expect(lastContactText(null)).toBe("Sem contato registrado");
  });

  it("states the calculation date and the contact confirmation in Recife", () => {
    expect(calculatedText("2026-12-01T09:00:00.000Z")).toBe(
      "Calculado em 01/12/2026",
    );
    expect(contactConfirmation("2026-12-06T17:30:00.000Z")).toBe(
      "Contato registrado em 06/12/2026 às 14:30.",
    );
  });
});

describe("F27 / US-027 filter options from the loaded customers", () => {
  it("lists distinct sellers and segments, sorted by label", () => {
    const options = filterOptions([
      item({ segment: "Varejo", seller: { code: "V02", name: null } }),
      item({ segment: "Construtora" }),
      item({
        segment: "Varejo",
        seller: { code: "V01", name: "Patrícia Lins" },
      }),
    ]);

    expect(options.sellers).toEqual([
      { value: "V01", label: "Patrícia Lins (V01)" },
      { value: "V02", label: "V02" },
    ]);
    expect(options.segments).toEqual([
      { value: "Construtora", label: "Construtora" },
      { value: "Varejo", label: "Varejo" },
    ]);
  });

  it("labels a seller whose name is the code once", () => {
    const seller = { code: "Patrícia Lins", name: "Patrícia Lins" };

    expect(filterOptions([item({ seller })]).sellers).toEqual([
      { value: "Patrícia Lins", label: "Patrícia Lins" },
    ]);
  });

  it("has no options without customers", () => {
    expect(filterOptions([])).toEqual({ sellers: [], segments: [] });
  });
});

describe("F27 / US-027 contact note and errors", () => {
  it("accepts an empty note and up to 500 characters after trimming", () => {
    expect(noteError("")).toBeUndefined();
    expect(noteError("a".repeat(500))).toBeUndefined();
    expect(noteError(`  ${"a".repeat(500)}  `)).toBeUndefined();
  });

  it("explains the limit for 501 characters", () => {
    expect(noteError("a".repeat(501))).toBe(
      "A nota pode ter até 500 caracteres.",
    );
  });

  const failure = (status: number) =>
    new ApiError("failed", {
      status,
      url: "http://localhost:3001/churn-risks/C0016/contacts",
      body: { detail: "Customer not found" },
    });

  it("says the customer is no longer available on 404", () => {
    expect(contactErrorMessage(failure(404))).toBe(
      "Este cliente não está mais disponível para você.",
    );
  });

  it.each([
    ["400", failure(400)],
    ["403", failure(403)],
    ["500", failure(500)],
    [
      "a response outside the contract",
      new ApiContractError("bad", {
        status: 201,
        url: "x",
        body: {},
        issues: [],
      }),
    ],
    ["a network failure", new TypeError("Failed to fetch")],
  ])("shows the generic message for %s, never the API text", (_case, error) => {
    expect(contactErrorMessage(error)).toBe(
      "Não foi possível registrar o contato. Tente de novo.",
    );
  });
});
