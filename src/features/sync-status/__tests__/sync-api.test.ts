import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import { getSyncStatus } from "../api/get-sync-status";

const API = "http://localhost:3001";
const entity = {
  lastSuccessAt: "2026-11-30T17:00:00.000Z",
  lastAttemptAt: "2026-11-30T17:00:00.000Z",
  lastResult: "SUCCESS",
};

describe("F04 / US-002 sync status call", () => {
  it("reads the sync status of customers, products, and receivables", async () => {
    const status = { customers: entity, products: entity, receivables: entity };
    server.use(http.get(`${API}/sync/status`, () => HttpResponse.json(status)));

    await expect(
      getSyncStatus(createApiClient({ baseUrl: API })),
    ).resolves.toEqual(status);
  });
});
