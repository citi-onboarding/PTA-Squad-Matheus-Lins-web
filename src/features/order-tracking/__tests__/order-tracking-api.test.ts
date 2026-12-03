import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getOrderDetail } from "../api/get-order-detail";
import { getOrderHistory } from "../api/get-order-history";
import { listOrders } from "../api/list-orders";

const API = "http://localhost:3001";
// Created per call so the client uses the fetch MSW intercepts.
const client = () => createApiClient({ baseUrl: API });

const summary = {
  id: 7,
  customerCode: "C0016",
  customerName: "Instaladora Garanhuns Ltda",
  createdAt: "2026-12-02T13:00:00.000Z",
  totalCents: 2_500_000,
  status: "CREDIT_BLOCKED",
  erpOrderNumber: null,
  source: "PORTAL",
  createdBy: { id: 3, name: "Marina Costa" },
};

const detail = {
  id: 7,
  customerCode: "C0016",
  customerName: "Instaladora Garanhuns Ltda",
  status: "CREDIT_BLOCKED",
  items: [
    {
      productCode: "P0101",
      description: "Cabo flexível 2,5 mm",
      unit: "RL",
      quantity: 3,
      unitPriceCents: 18_990,
      subtotalCents: 56_970,
    },
  ],
  totalCents: 56_970,
  availableLimitCents: 250_000,
  excessCents: 0,
  updatedAt: "2026-12-02T13:05:00.000Z",
  erpOrderNumber: null,
  source: "PORTAL",
  createdAt: "2026-12-02T13:00:00.000Z",
  createdBy: { id: 3, name: "Marina Costa" },
  canEdit: false,
};

const history = [
  {
    from: null,
    to: "DRAFT",
    at: "2026-12-02T13:00:00.000Z",
    user: { id: 3, name: "Marina Costa" },
    note: null,
  },
  {
    from: "DRAFT",
    to: "CREDIT_BLOCKED",
    at: "2026-12-02T13:05:00.000Z",
    user: null,
    note: "Limite insuficiente.",
  },
];

function answer(path: string, body: JsonBodyType, seen?: URL[]) {
  server.use(
    http.get(`${API}/${path}`, ({ request }) => {
      seen?.push(new URL(request.url));
      return HttpResponse.json(body);
    }),
  );
}

describe("F09 / US-009 order tracking API", () => {
  it("lists orders with the given filters as query parameters", async () => {
    const seen: URL[] = [];
    answer("orders", { items: [summary] }, seen);

    await expect(
      listOrders(client(), {
        q: "garanhuns",
        status: "CREDIT_BLOCKED",
        customerCode: "C0016",
      }),
    ).resolves.toEqual([summary]);
    expect(Object.fromEntries(seen[0]?.searchParams ?? [])).toEqual({
      q: "garanhuns",
      status: "CREDIT_BLOCKED",
      customerCode: "C0016",
    });
  });

  it("sends no query parameter for absent filters", async () => {
    const seen: URL[] = [];
    answer("orders", { items: [] }, seen);

    await expect(listOrders(client(), {})).resolves.toEqual([]);
    expect(seen[0]?.search).toBe("");
  });

  it("rejects a listing that breaks the contract", async () => {
    answer("orders", { items: [{ ...summary, createdBy: "Marina" }] });

    await expect(listOrders(client(), {})).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("reads the order detail with creator, source, and canEdit", async () => {
    answer("orders/7", detail);

    await expect(getOrderDetail(client(), 7)).resolves.toMatchObject({
      id: 7,
      customerName: "Instaladora Garanhuns Ltda",
      source: "PORTAL",
      erpOrderNumber: null,
      createdBy: { id: 3, name: "Marina Costa" },
      canEdit: false,
      items: [{ productCode: "P0101", quantity: 3, unit: "RL" }],
    });
  });

  it("rejects a detail without canEdit", async () => {
    const withoutCanEdit: Partial<typeof detail> = { ...detail };
    delete withoutCanEdit.canEdit;
    answer("orders/7", withoutCanEdit);

    await expect(getOrderDetail(client(), 7)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("reads the history oldest first, with null users and notes", async () => {
    answer("orders/7/history", { items: history });

    await expect(getOrderHistory(client(), 7)).resolves.toEqual(history);
  });

  it("rejects a history entry with an unknown status", async () => {
    answer("orders/7/history", {
      items: [{ ...history[0], to: "EXPIRED" }],
    });

    await expect(getOrderHistory(client(), 7)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
