import { z } from "zod";

// Matches the backend `GET /contracts` contract (backend change `f21-contracts`).
// Calendar dates are `YYYY-MM-DD` without a time or zone.
export const CONTRACT_STATUSES = [
  "ON_TIME",
  "NOTICE_DUE",
  "NOTICE_OVERDUE",
  "EXPIRED",
] as const;

const calendarDate = z.iso.date();

export const contractSchema = z.object({
  id: z.number().int(),
  number: z.string(),
  customerCode: z.string(),
  customerName: z.string(),
  startDate: calendarDate,
  endDate: calendarDate,
  noticeDays: z.number().int(),
  noticeDeadline: calendarDate,
  status: z.enum(CONTRACT_STATUSES),
  autoRenewal: z.boolean(),
  paymentTermDays: z.array(z.number().int()),
  minimumMonthlyVolumeCents: z.number().int(),
  hasAmendment: z.boolean(),
  documentId: z.number().int().nullable(),
  createdBy: z.object({ id: z.number().int(), name: z.string() }),
  createdAt: z.iso.datetime({ offset: true }),
});

export const contractListSchema = z.object({ items: z.array(contractSchema) });

export type Contract = z.infer<typeof contractSchema>;
export type ContractStatus = Contract["status"];

export function isContractStatus(value: unknown): value is ContractStatus {
  return CONTRACT_STATUSES.some((status) => status === value);
}

export type ContractFilter = {
  status?: ContractStatus | undefined;
  customerCode?: string | undefined;
};
