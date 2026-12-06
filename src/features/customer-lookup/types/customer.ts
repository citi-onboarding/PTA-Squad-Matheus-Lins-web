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

/** The latest churn-model result of the customer, or null (US-004, F27). */
const customerChurnRiskSchema = z.object({
  band: z.enum(["HIGH", "MEDIUM", "LOW"]),
  mainReason: z.string(),
  calculatedAt: z.iso.datetime({ offset: true }),
});

export const customerDetailSchema = customerSummarySchema.extend({
  segment: z.string(),
  registeredAt: z.iso.datetime({ offset: true }),
  creditLimitCents: cents,
  openAmountCents: cents,
  overdueAmountCents: cents,
  lastUpdatedAt: z.iso.datetime({ offset: true }),
  overdueReceivables: z.array(overdueReceivableSchema),
  churnRisk: customerChurnRiskSchema.nullable(),
});

export type CustomerSummary = z.infer<typeof customerSummarySchema>;
export type CustomerStatusCode = CustomerSummary["status"];
export type OverdueReceivable = z.infer<typeof overdueReceivableSchema>;
export type CustomerDetail = z.infer<typeof customerDetailSchema>;
export type CustomerChurnRisk = z.infer<typeof customerChurnRiskSchema>;
