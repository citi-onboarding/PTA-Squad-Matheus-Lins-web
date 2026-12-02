import { z } from "zod";

// Matches the backend `GET /customers`, `GET /customers/:code`, and
// `POST /customers/:code/refresh` contracts.
const cents = z.number().int();

export const customerSummarySchema = z.object({
  code: z.string(),
  legalName: z.string(),
  cnpj: z.string(),
  city: z.string(),
  state: z.string(),
  sellerCode: z.string(),
  status: z.enum(["ACTIVE", "BLOCKED", "INACTIVE"]),
  availableLimitCents: cents,
});

export const customerSearchResultSchema = z.object({
  items: z.array(customerSummarySchema),
});

const overdueReceivableSchema = z.object({
  number: z.number().int(),
  installment: z.string(),
  amountCents: cents,
  dueAt: z.iso.datetime({ offset: true }),
  daysOverdue: z.number().int(),
});

export const customerDetailSchema = customerSummarySchema.extend({
  segment: z.string(),
  registeredAt: z.iso.datetime({ offset: true }),
  creditLimitCents: cents,
  openAmountCents: cents,
  overdueAmountCents: cents,
  lastUpdatedAt: z.iso.datetime({ offset: true }),
  overdueReceivables: z.array(overdueReceivableSchema),
});

// The 503 problem of `POST /customers/:code/refresh` keeps the time of the
// stored data (F03).
export const refreshUnavailableSchema = z.object({
  lastUpdatedAt: z.iso.datetime({ offset: true }),
});

export type CustomerSummary = z.infer<typeof customerSummarySchema>;
export type CustomerStatusCode = CustomerSummary["status"];
export type OverdueReceivable = z.infer<typeof overdueReceivableSchema>;
export type CustomerDetail = z.infer<typeof customerDetailSchema>;
