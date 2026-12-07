import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getCustomer } from "../api/get-customer";
import { refreshCustomer } from "../api/refresh-customer";
import { searchCustomers } from "../api/search-customers";

const API = "http://localhost:3001";
// Created per call so the client uses the fetch MSW intercepts.
const client = () => createApiClient({ baseUrl: API });

const item = {
  code: "C0016",
  legalName: "Instaladora Garanhuns Ltda",
  cnpj: "46042350000111",
  city: "Garanhuns",
  state: "PE",
  sellerCode: "Patrícia Lins",
  status: "ACTIVE",
  availableLimitCents: 250_000,
};

const detail = {
  ...item,
  segment: "Instaladora",
  registeredAt: "2021-12-20T03:00:00.000Z",
  creditLimitCents: 1_000_000,
  openAmountCents: 500_000,
  overdueAmountCents: 250_000,
  lastUpdatedAt: "2026-11-30T17:00:00.000Z",
  overdueReceivables: [
    {
      number: 9001,
      installment: "1/3",
      amountCents: 250_000,
      dueAt: "2026-11-20T03:00:00.000Z",
      daysOverdue: 10,
    },
  ],
  churnRisk: null,
};

/** The latest churn-model result the backend adds to the detail (F27 #24). */
const churnRisk = {
  band: "HIGH",
  mainReason: "Sem compras há 120 dias",
  calculatedAt: "2026-12-01T09:00:00.000Z",
};

/** A copy of a response object without one field. */
function without(value: Record<string, unknown>, field: string) {
  const copy = { ...value };
  delete copy[field];
  return copy;
}

describe("F04 / US-004 customer API calls", () => {
  it("sends the typed term as q and returns the items", async () => {
    let q: string | null = null;
    server.use(
      http.get(`${API}/customers`, ({ request }) => {
        q = new URL(request.url).searchParams.get("q");
        return HttpResponse.json({ items: [item] });
      }),
    );

    await expect(
      searchCustomers(client(), "46.042.350/0001-11"),
    ).resolves.toEqual([item]);
    expect(q).toBe("46.042.350/0001-11");
  });

  it("sends no q for the whole portfolio", async () => {
    let hasQ = true;
    server.use(
      http.get(`${API}/customers`, ({ request }) => {
        hasQ = new URL(request.url).searchParams.has("q");
        return HttpResponse.json({ items: [] });
      }),
    );

    await expect(searchCustomers(client())).resolves.toEqual([]);
    expect(hasQ).toBe(false);
  });

  it("reads a customer record by its encoded code", async () => {
    let path = "";
    server.use(
      http.get(`${API}/customers/:code`, ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json(detail);
      }),
    );

    await expect(getCustomer(client(), "C0016")).resolves.toEqual(detail);
    expect(path).toBe("/customers/C0016");
  });

  it("rejects a record outside the contract", async () => {
    server.use(
      http.get(`${API}/customers/:code`, () =>
        HttpResponse.json({ ...detail, status: "SUSPENDED" }),
      ),
    );

    await expect(getCustomer(client(), "C0016")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("F03 / US-003 posts the refresh of a customer by its encoded code and returns the record", async () => {
    let method = "";
    let path = "";
    server.use(
      http.post(`${API}/customers/:code/refresh`, ({ request }) => {
        method = request.method;
        path = new URL(request.url).pathname;
        return HttpResponse.json(detail);
      }),
    );

    await expect(refreshCustomer(client(), "C 16")).resolves.toEqual(detail);
    expect(method).toBe("POST");
    expect(path).toBe("/customers/C%2016/refresh");
  });

  it("F27 / US-004 reads the churn risk of a record", async () => {
    server.use(
      http.get(`${API}/customers/:code`, () =>
        HttpResponse.json({ ...detail, churnRisk }),
      ),
    );

    await expect(getCustomer(client(), "C0016")).resolves.toEqual({
      ...detail,
      churnRisk,
    });
  });

  it("F27 / US-004 reads a record without a risk calculation as null", async () => {
    server.use(
      http.get(`${API}/customers/:code`, () => HttpResponse.json(detail)),
    );

    const record = await getCustomer(client(), "C0016");
    expect(record.churnRisk).toBeNull();
  });

  it.each([
    ["without churnRisk", without(detail, "churnRisk")],
    [
      "with an unknown band",
      { ...detail, churnRisk: { ...churnRisk, band: "CRITICAL" } },
    ],
    [
      "with a risk without a reason",
      {
        ...detail,
        churnRisk: { band: "LOW", calculatedAt: churnRisk.calculatedAt },
      },
    ],
  ])("F27 / US-004 rejects a record %s", async (_case, bad) => {
    server.use(
      http.get(`${API}/customers/:code`, () => HttpResponse.json(bad)),
    );

    await expect(getCustomer(client(), "C0016")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("F27 / US-004 keeps the churn risk of a refreshed record", async () => {
    server.use(
      http.post(`${API}/customers/:code/refresh`, () =>
        HttpResponse.json({ ...detail, churnRisk }),
      ),
    );

    const record = await refreshCustomer(client(), "C0016");
    expect(record.churnRisk).toEqual(churnRisk);
  });

  it("F03 / US-003 rejects a refreshed record without lastUpdatedAt", async () => {
    const withoutTime: Record<string, unknown> = { ...detail };
    delete withoutTime.lastUpdatedAt;
    server.use(
      http.post(`${API}/customers/:code/refresh`, () =>
        HttpResponse.json(withoutTime),
      ),
    );

    await expect(refreshCustomer(client(), "C0016")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
