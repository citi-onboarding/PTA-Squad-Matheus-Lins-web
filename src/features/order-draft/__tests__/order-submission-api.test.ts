import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { submitOrder } from "../api/submit-order";
import { submissionOutcome } from "@/shared/lib/order-submission/submission-outcome";

const API = "http://localhost:3001";
const client = () => createApiClient({ baseUrl: API });
const REVIEW = "3f0c2b4e-8a1d-4c3e-9b7a-2d5e6f708192";

/** Answers the submit route with `status` and `body` and records the body sent. */
function answerSubmit(status: number, body: JsonBodyType) {
  const seen: { path: string; body: unknown } = { path: "", body: undefined };
  server.use(
    http.post(`${API}/orders/:id/submit`, async ({ request }) => {
      seen.path = new URL(request.url).pathname;
      seen.body = await request.json();
      return HttpResponse.json(body, {
        status,
        headers: { "Content-Type": "application/problem+json" },
      });
    }),
  );
  return seen;
}

/** The ApiError the client throws for a Problem Details answer. */
async function failure(status: number, body: JsonBodyType): Promise<unknown> {
  answerSubmit(status, body);
  return submitOrder(client(), 42).catch((error: unknown) => error);
}

const problem = (status: number, code: string, extra = {}) => ({
  type: "about:blank",
  title: "Order submission",
  status,
  detail: "Detalhe da API.",
  instance: "/orders/42/submit",
  requestId: "req-1",
  code,
  ...extra,
});

describe("F07 / US-007 order submission API call", () => {
  it("posts an empty body and returns the ERP number", async () => {
    const seen = answerSubmit(200, {
      id: 42,
      status: "SENT_TO_ERP",
      erpOrderNumber: 4321,
    });

    await expect(submitOrder(client(), 42)).resolves.toEqual({
      id: 42,
      status: "SENT_TO_ERP",
      erpOrderNumber: 4321,
    });
    expect(seen).toEqual({ path: "/orders/42/submit", body: {} });
  });

  it("confirms exactly the price review shown (RN-12)", async () => {
    const seen = answerSubmit(200, {
      id: 42,
      status: "SENT_TO_ERP",
      erpOrderNumber: 4321,
    });

    await submitOrder(client(), 42, { priceReviewId: REVIEW });

    expect(seen.body).toEqual({ confirmPrices: true, priceReviewId: REVIEW });
  });

  it("rejects an acceptance without an ERP number", async () => {
    answerSubmit(200, { id: 42, status: "SENT_TO_ERP" });

    await expect(submitOrder(client(), 42)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe("F07 / US-007 submission outcome", () => {
  it("reads a price review with its items and new total", async () => {
    const changes = [
      {
        productCode: "P0101",
        oldUnitPriceCents: 18_990,
        newUnitPriceCents: 19_990,
      },
    ];
    const error = await failure(
      409,
      problem(409, "PRICE_CHANGED", {
        priceReviewId: REVIEW,
        changes,
        totalCents: 59_970,
      }),
    );

    expect(submissionOutcome(error)).toEqual({
      kind: "price-changed",
      priceReviewId: REVIEW,
      changes,
      totalCents: 59_970,
    });
  });

  it("reads a credit block with its amounts", async () => {
    const error = await failure(
      422,
      problem(422, "CREDIT_LIMIT_EXCEEDED", {
        reason: "CREDIT_LIMIT_EXCEEDED",
        availableLimitCents: 50_000,
        totalCents: 56_970,
        excessCents: 6_970,
      }),
    );

    expect(submissionOutcome(error)).toEqual({
      kind: "credit",
      availableLimitCents: 50_000,
      totalCents: 56_970,
      excessCents: 6_970,
    });
  });

  it.each([
    [
      422,
      problem(422, "CUSTOMER_NOT_ACTIVE", { reason: "CUSTOMER_NOT_ACTIVE" }),
      { kind: "customer-inactive" },
    ],
    [
      422,
      problem(422, "ERP_UNAVAILABLE", {
        reason: "ERP_UNAVAILABLE",
        totalCents: 56_970,
        availableLimitCents: null,
        excessCents: null,
      }),
      { kind: "erp-unavailable" },
    ],
    [422, problem(422, "INVALID_PRODUCT"), { kind: "invalid-product" }],
    [422, problem(422, "INVALID_ITEMS"), { kind: "invalid-items" }],
    [422, problem(422, "INVALID_AMOUNTS"), { kind: "invalid-amount" }],
    [422, problem(422, "SOMETHING_NEW"), { kind: "rejected" }],
    [
      422,
      problem(422, "ERP_REFUSED"),
      { kind: "refused", detail: "Detalhe da API." },
    ],
    [403, problem(403, "FORBIDDEN"), { kind: "forbidden" }],
    [409, problem(409, "SUBMITTING"), { kind: "conflict" }],
    [409, problem(409, "SUBMIT_ERROR"), { kind: "conflict" }],
    [502, problem(502, "SUBMIT_ERROR"), { kind: "error" }],
  ])("reads a %i %o", async (status, body, outcome) => {
    expect(submissionOutcome(await failure(status, body))).toEqual(outcome);
  });

  it("treats a network failure as a submission error", () => {
    expect(submissionOutcome(new TypeError("Failed to fetch"))).toEqual({
      kind: "error",
    });
  });

  it("treats an unreadable problem as a submission error", () => {
    const error = new ApiError("Bad", {
      status: 409,
      url: `${API}/orders/42/submit`,
      body: { code: "PRICE_CHANGED" },
    });

    expect(submissionOutcome(error)).toEqual({ kind: "error" });
  });
});
