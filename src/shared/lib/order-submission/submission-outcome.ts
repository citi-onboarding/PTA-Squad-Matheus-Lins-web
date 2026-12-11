import { ApiError } from "@/shared/lib/api/errors";

import { submissionProblemSchema } from "./order-submission";
import type { PriceChange } from "./order-submission";

/** What a failed submission or finance approval means for the screen (F07, F08). */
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
  | { kind: "customer-inactive" }
  | { kind: "erp-unavailable" }
  | { kind: "invalid-product" }
  | { kind: "invalid-items" }
  | { kind: "invalid-amount" }
  /** The ERP refused the order; the API reason is in Portuguese. */
  | { kind: "refused"; detail: string }
  /** Any other rejection; its API text is not shown (design decision 7). */
  | { kind: "rejected" }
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
      return { kind: "customer-inactive" };
    if (problem.reason === "ERP_UNAVAILABLE")
      return { kind: "erp-unavailable" };
    if (problem.code === "INVALID_PRODUCT") return { kind: "invalid-product" };
    if (problem.code === "INVALID_ITEMS") return { kind: "invalid-items" };
    if (problem.code === "INVALID_AMOUNTS") return { kind: "invalid-amount" };
    if (problem.code === "ERP_REFUSED")
      return { kind: "refused", detail: problem.detail };
    return { kind: "rejected" };
  }

  return { kind: "error" };
}
