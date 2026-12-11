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

// The limits of backend POST /contracts (f21-contracts).
const MAX_NUMBER_LENGTH = 50;
const MAX_CUSTOMER_CODE_LENGTH = 20;
const MAX_NOTICE_DAYS = 3650;
const MAX_PAYMENT_TERMS = 12;
const MAX_PAYMENT_TERM_DAYS = 365;

/** The form filled with the proposal; the document's customer as fallback. */
export function contractFormFrom(
  proposal: ContractProposal,
  documentCustomerCode: string | null,
): ContractFormValues {
  return {
    number: proposal.number ?? "",
    customerCode: proposal.customerCode ?? documentCustomerCode ?? "",
    startDate: brazilianDate(proposal.startDate) ?? "",
    endDate: brazilianDate(proposal.endDate) ?? "",
    noticeDays: proposal.noticeDays === null ? "" : String(proposal.noticeDays),
    autoRenewal: proposal.autoRenewal ?? false,
    paymentTermDays: proposal.paymentTermDays?.join(", ") ?? "",
    minimumMonthlyVolume:
      proposal.minimumMonthlyVolumeCents === null
        ? ""
        : centsToReaisInput(proposal.minimumMonthlyVolumeCents),
  };
}

/** Reais as typed ("1.234,56", "1234,5", "1234") to cents, or null. */
export function reaisToCents(text: string): number | null {
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const whole = Number(match[1].replaceAll(".", ""));
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  return whole * 100 + fraction;
}

/** Cents as the form shows them: "1234,56". */
export function centsToReaisInput(cents: number): string {
  const whole = Math.floor(cents / 100);
  const fraction = String(cents % 100).padStart(2, "0");
  return `${whole},${fraction}`;
}

/** "30, 60, 90" to [30, 60, 90], or null when not distinct and ascending. */
export function parsePaymentTerms(text: string): number[] | null {
  const parts = text.split(",").map((part) => part.trim());
  if (parts.length > MAX_PAYMENT_TERMS) return null;
  if (!parts.every((part) => /^\d+$/.test(part))) return null;
  const days = parts.map(Number);
  const valid = days.every(
    (day, index) =>
      day >= 1 &&
      day <= MAX_PAYMENT_TERM_DAYS &&
      (index === 0 || day > days[index - 1]),
  );
  return valid ? days : null;
}

const messages = {
  number: "Informe o número do contrato.",
  numberLength: `O número tem no máximo ${MAX_NUMBER_LENGTH} caracteres.`,
  customerCode: "Informe o código do cliente.",
  customerCodeLength: `O código tem no máximo ${MAX_CUSTOMER_CODE_LENGTH} caracteres.`,
  startDate: "Informe a data de início.",
  endDate: "Informe a data de término.",
  endBeforeStart: "O término não pode ser antes do início.",
  noticeDays: `Informe o aviso prévio em dias, de 0 a ${MAX_NOTICE_DAYS}.`,
  paymentTermDays:
    "Informe os prazos em dias, em ordem crescente, separados por vírgula (ex.: 30, 60, 90).",
  minimumMonthlyVolume:
    "Informe o volume mínimo mensal em reais (ex.: 15.000,00).",
};

/** `2026-12-31` → `31/12/2026` (PM: dd/mm/aaaa everywhere). */
export function brazilianDate(date: string | null): string | null {
  return date ? date.split("-").reverse().join("/") : null;
}

/** `31/12/2026` as typed → `2026-12-31`, or null for anything else. */
export function calendarDateFrom(text: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const valid =
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day);
  return valid ? `${year}-${month}-${day}` : null;
}

/** The `POST /contracts` body, or each field's problem. */
export function contractBodyFrom(
  values: ContractFormValues,
  context: { documentId: number; hasAmendment: boolean },
): ContractFormResult {
  const errors: ContractFormErrors = {};
  const number = values.number.trim();
  const customerCode = values.customerCode.trim();
  const noticeText = values.noticeDays.trim();
  const noticeDays = /^\d+$/.test(noticeText) ? Number(noticeText) : null;
  const paymentTermDays = parsePaymentTerms(values.paymentTermDays);
  const minimumMonthlyVolumeCents = reaisToCents(values.minimumMonthlyVolume);
  const startDate = calendarDateFrom(values.startDate);
  const endDate = calendarDateFrom(values.endDate);

  if (!number) errors.number = messages.number;
  else if (number.length > MAX_NUMBER_LENGTH)
    errors.number = messages.numberLength;
  if (!customerCode) errors.customerCode = messages.customerCode;
  else if (customerCode.length > MAX_CUSTOMER_CODE_LENGTH)
    errors.customerCode = messages.customerCodeLength;
  if (!startDate) errors.startDate = messages.startDate;
  if (!endDate) errors.endDate = messages.endDate;
  else if (startDate && endDate < startDate)
    errors.endDate = messages.endBeforeStart;
  if (noticeDays === null || noticeDays > MAX_NOTICE_DAYS)
    errors.noticeDays = messages.noticeDays;
  if (!paymentTermDays) errors.paymentTermDays = messages.paymentTermDays;
  if (minimumMonthlyVolumeCents === null)
    errors.minimumMonthlyVolume = messages.minimumMonthlyVolume;

  if (
    Object.keys(errors).length > 0 ||
    !startDate ||
    !endDate ||
    noticeDays === null ||
    !paymentTermDays ||
    minimumMonthlyVolumeCents === null
  )
    return { ok: false, errors };

  return {
    ok: true,
    body: {
      number,
      customerCode,
      startDate,
      endDate,
      noticeDays,
      autoRenewal: values.autoRenewal,
      paymentTermDays,
      minimumMonthlyVolumeCents,
      hasAmendment: context.hasAmendment,
      documentId: context.documentId,
    },
  };
}
