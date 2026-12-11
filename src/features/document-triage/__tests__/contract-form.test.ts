import { describe, expect, it } from "vitest";

import {
  centsToReaisInput,
  contractBodyFrom,
  contractFormFrom,
  parsePaymentTerms,
  reaisToCents,
} from "../lib/contract-form";
import type { ContractFormValues } from "../lib/contract-form";
import { contractProposal } from "./document-fixtures";

const context = { documentId: 43, hasAmendment: false };

/** The form filled from the fixture proposal; dates as dd/mm/aaaa (PM). */
const filled = (): ContractFormValues => ({
  number: "CT-2026-014",
  customerCode: "C0040",
  startDate: "01/01/2026",
  endDate: "31/12/2026",
  noticeDays: "60",
  autoRenewal: true,
  paymentTermDays: "30, 60, 90",
  minimumMonthlyVolume: "15000,00",
});

describe("F20 / US-020 filling the contract form from the proposal", () => {
  it("uses every proposed field", () => {
    expect(contractFormFrom(contractProposal, "C0040")).toEqual(filled());
  });

  it("leaves fields not found blank, with the document's customer as fallback", () => {
    expect(
      contractFormFrom(
        {
          ...contractProposal,
          number: null,
          customerCode: null,
          startDate: null,
          endDate: null,
          noticeDays: null,
          autoRenewal: null,
          paymentTermDays: null,
          minimumMonthlyVolumeCents: null,
        },
        "C0040",
      ),
    ).toEqual({
      number: "",
      customerCode: "C0040",
      startDate: "",
      endDate: "",
      noticeDays: "",
      autoRenewal: false,
      paymentTermDays: "",
      minimumMonthlyVolume: "",
    });
  });

  it("leaves the customer code to be typed when none was identified", () => {
    expect(
      contractFormFrom({ ...contractProposal, customerCode: null }, null)
        .customerCode,
    ).toBe("");
  });
});

describe("F20 / US-020 money in reais (RN-13)", () => {
  it.each([
    ["15000,00", 1_500_000],
    ["15.000,00", 1_500_000],
    ["1.234.567,8", 123_456_780],
    ["1234", 123_400],
    ["0", 0],
    [" 99,9 ", 9_990],
  ])("reads %j as %i cents", (text, cents) => {
    expect(reaisToCents(text)).toBe(cents);
  });

  it.each(["", "abc", "-10", "12,345", "1.23,45", "12.5", "R$ 10"])(
    "refuses %j",
    (text) => {
      expect(reaisToCents(text)).toBeNull();
    },
  );

  it.each([
    [1_500_000, "15000,00"],
    [9_990, "99,90"],
    [5, "0,05"],
    [0, "0,00"],
  ])("shows %i cents as %j", (cents, text) => {
    expect(centsToReaisInput(cents)).toBe(text);
  });
});

describe("F20 / US-020 payment terms", () => {
  it.each([
    ["30, 60, 90", [30, 60, 90]],
    ["28", [28]],
    [" 30 ,60,  90 ", [30, 60, 90]],
  ])("reads %j", (text, days) => {
    expect(parsePaymentTerms(text)).toEqual(days);
  });

  it.each([
    "",
    "60, 30",
    "30, 30",
    "0, 30",
    "30, 366",
    "30; 60",
    "30,,60",
    "1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13",
  ])("refuses %j", (text) => {
    expect(parsePaymentTerms(text)).toBeNull();
  });
});

describe("F20 / US-020 the contract body", () => {
  it("builds the POST /contracts body with a corrected end date", () => {
    expect(
      contractBodyFrom(
        { ...filled(), endDate: "30/06/2027", number: " CT-2026-014 " },
        context,
      ),
    ).toEqual({
      ok: true,
      body: {
        number: "CT-2026-014",
        customerCode: "C0040",
        startDate: "2026-01-01",
        endDate: "2027-06-30",
        noticeDays: 60,
        autoRenewal: true,
        paymentTermDays: [30, 60, 90],
        minimumMonthlyVolumeCents: 1_500_000,
        hasAmendment: false,
        documentId: 43,
      },
    });
  });

  it("carries the amendment flag of the proposal", () => {
    const result = contractBodyFrom(filled(), {
      documentId: 43,
      hasAmendment: true,
    });

    expect(result).toMatchObject({ ok: true, body: { hasAmendment: true } });
  });

  it("names the problem of each empty field", () => {
    expect(
      contractBodyFrom(
        {
          number: "",
          customerCode: " ",
          startDate: "",
          endDate: "",
          noticeDays: "",
          autoRenewal: false,
          paymentTermDays: "",
          minimumMonthlyVolume: "",
        },
        context,
      ),
    ).toEqual({
      ok: false,
      errors: {
        number: "Informe o número do contrato.",
        customerCode: "Informe o código do cliente.",
        startDate: "Informe a data de início.",
        endDate: "Informe a data de término.",
        noticeDays: "Informe o aviso prévio em dias, de 0 a 3650.",
        paymentTermDays:
          "Informe os prazos em dias, em ordem crescente, separados por vírgula (ex.: 30, 60, 90).",
        minimumMonthlyVolume:
          "Informe o volume mínimo mensal em reais (ex.: 15.000,00).",
      },
    });
  });

  it("names the problem of each invalid field", () => {
    expect(
      contractBodyFrom(
        {
          ...filled(),
          number: "N".repeat(51),
          customerCode: "C".repeat(21),
          endDate: "31/12/2025",
          noticeDays: "3651",
          paymentTermDays: "90, 60",
          minimumMonthlyVolume: "15.000,005",
        },
        context,
      ),
    ).toEqual({
      ok: false,
      errors: {
        number: "O número tem no máximo 50 caracteres.",
        customerCode: "O código tem no máximo 20 caracteres.",
        endDate: "O término não pode ser antes do início.",
        noticeDays: "Informe o aviso prévio em dias, de 0 a 3650.",
        paymentTermDays:
          "Informe os prazos em dias, em ordem crescente, separados por vírgula (ex.: 30, 60, 90).",
        minimumMonthlyVolume:
          "Informe o volume mínimo mensal em reais (ex.: 15.000,00).",
      },
    });
  });

  it.each(["1,5", "-1", "dez"])("refuses the notice days %j", (noticeDays) => {
    expect(contractBodyFrom({ ...filled(), noticeDays }, context)).toEqual({
      ok: false,
      errors: { noticeDays: "Informe o aviso prévio em dias, de 0 a 3650." },
    });
  });

  it("accepts an end date on the start date", () => {
    expect(
      contractBodyFrom({ ...filled(), endDate: "01/01/2026" }, context),
    ).toMatchObject({ ok: true });
  });

  it("compares dates across years, not as text", () => {
    expect(
      contractBodyFrom(
        { ...filled(), startDate: "15/06/2026", endDate: "01/01/2027" },
        context,
      ),
    ).toMatchObject({
      ok: true,
      body: { startDate: "2026-06-15", endDate: "2027-01-01" },
    });
  });

  it("reads typed dates with spaces around them", () => {
    expect(
      contractBodyFrom({ ...filled(), startDate: " 01/01/2026 " }, context),
    ).toMatchObject({ ok: true, body: { startDate: "2026-01-01" } });
  });

  it.each([
    "31/02/2027",
    "29/02/2027",
    "00/01/2027",
    "01/13/2027",
    "2027-06-30",
    "1/1/2027",
    "30/06/27",
  ])("refuses the typed date %j (dd/mm/aaaa only)", (endDate) => {
    expect(contractBodyFrom({ ...filled(), endDate }, context)).toEqual({
      ok: false,
      errors: { endDate: "Informe a data de término." },
    });
  });

  it("accepts 29/02 in a leap year", () => {
    expect(
      contractBodyFrom({ ...filled(), endDate: "29/02/2028" }, context),
    ).toMatchObject({ ok: true, body: { endDate: "2028-02-29" } });
  });
});
