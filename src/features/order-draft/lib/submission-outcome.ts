import { ApiError } from "@/shared/lib/api/errors";

import { submissionProblemSchema } from "../types/order-submission";
import type { PriceChange } from "../types/order-submission";

/** What a failed submission means for the screen (F07, US-007). */
export type SubmissionOutcome =
  | {
      kind: "price-changed";
      priceReviewId: string;
      changes: PriceChange[];
      totalCents: number;
    }
  | {
      kind: "credit";
      availableLimitCents: number;
      totalCents: number;
      excessCents: number;
    }
  | { kind: "customer-inactive"; detail: string }
  | { kind: "erp-unavailable" }
  | { kind: "invalid-product" }
  | { kind: "refused"; detail: string }
  | { kind: "forbidden" }
  /** The order is not submittable now: read it again (design decision 2). */
  | { kind: "conflict" }
  /** No confirmed ERP outcome: the same order may be retried (RN-07). */
  | { kind: "error" };

export function submissionOutcome(error: unknown): SubmissionOutcome {
  if (!(error instanceof ApiError)) return { kind: "error" };
  if (error.status === 403) return { kind: "forbidden" };
  const parsed = submissionProblemSchema.safeParse(error.body);
  if (!parsed.success) return { kind: "error" };
  const problem = parsed.data;

  if (error.status === 409) {
    if (problem.code !== "PRICE_CHANGED") return { kind: "conflict" };
    if (
      problem.priceReviewId === undefined ||
      problem.changes === undefined ||
      problem.totalCents === undefined
    )
      return { kind: "error" };
    return {
      kind: "price-changed",
      priceReviewId: problem.priceReviewId,
      changes: problem.changes,
      totalCents: problem.totalCents,
    };
  }

  if (error.status === 422) {
    if (problem.reason === "CREDIT_LIMIT_EXCEEDED") {
      const { availableLimitCents, totalCents, excessCents } = problem;
      // Without the amounts the credit could not be confirmed (null by contract).
      if (
        availableLimitCents == null ||
        totalCents == null ||
        excessCents == null
      )
        return { kind: "erp-unavailable" };
      return { kind: "credit", availableLimitCents, totalCents, excessCents };
    }
    if (problem.reason === "CUSTOMER_NOT_ACTIVE")
      return { kind: "customer-inactive", detail: problem.detail };
    if (problem.reason === "ERP_UNAVAILABLE")
      return { kind: "erp-unavailable" };
    if (problem.code === "INVALID_PRODUCT") return { kind: "invalid-product" };
    return { kind: "refused", detail: problem.detail };
  }

  return { kind: "error" };
}
