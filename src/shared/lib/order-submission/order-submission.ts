import { z } from "zod";

// Matches the backend order submission contracts (backend change
// f07-order-submission): `SubmittedOrder` and `OrderSubmissionProblem`. The
// finance approval (backend f08-finance-approval) answers with the same shapes.
const cents = z.number().int();

export const submittedOrderSchema = z.object({
  id: z.number().int(),
  status: z.literal("SENT_TO_ERP"),
  erpOrderNumber: z.number().int().positive(),
});

const priceChangeSchema = z.object({
  productCode: z.string(),
  oldUnitPriceCents: cents,
  newUnitPriceCents: cents,
});

export const submissionProblemSchema = z.object({
  status: z.number().int(),
  detail: z.string(),
  code: z.string().optional(),
  reason: z.string().optional(),
  priceReviewId: z.string().optional(),
  changes: z.array(priceChangeSchema).optional(),
  totalCents: cents.optional(),
  availableLimitCents: cents.nullable().optional(),
  excessCents: cents.nullable().optional(),
});

export type SubmittedOrder = z.infer<typeof submittedOrderSchema>;
export type PriceChange = z.infer<typeof priceChangeSchema>;
export type SubmissionProblem = z.infer<typeof submissionProblemSchema>;
