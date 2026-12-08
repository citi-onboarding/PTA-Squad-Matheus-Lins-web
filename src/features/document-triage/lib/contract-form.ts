/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
import type { ContractBody, ContractProposal } from "../types/document";

/** The contract form as typed (design D9). */
export type ContractFormValues = {
  number: string;
  customerCode: string;
  startDate: string;
  endDate: string;
  noticeDays: string;
  autoRenewal: boolean;
  paymentTermDays: string;
  minimumMonthlyVolume: string;
};

export type ContractFormErrors = Partial<
  Record<keyof ContractFormValues, string>
>;

export type ContractFormResult =
  { ok: true; body: ContractBody } | { ok: false; errors: ContractFormErrors };

/** The form filled with the proposal; the document's customer as fallback. */
export function contractFormFrom(
  _proposal: ContractProposal,
  _documentCustomerCode: string | null,
): ContractFormValues {
  throw new Error("Not implemented");
}

/** Reais as typed ("1.234,56", "1234,5", "1234") to cents, or null. */
export function reaisToCents(_text: string): number | null {
  throw new Error("Not implemented");
}

/** Cents as the form shows them: "1234,56". */
export function centsToReaisInput(_cents: number): string {
  throw new Error("Not implemented");
}

/** "30, 60, 90" to [30, 60, 90], or null when not distinct and ascending. */
export function parsePaymentTerms(_text: string): number[] | null {
  throw new Error("Not implemented");
}

/** The `POST /contracts` body, or each field's problem. */
export function contractBodyFrom(
  _values: ContractFormValues,
  _context: { documentId: number; hasAmendment: boolean },
): ContractFormResult {
  throw new Error("Not implemented");
}
