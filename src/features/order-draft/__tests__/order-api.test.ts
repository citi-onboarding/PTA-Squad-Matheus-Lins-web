import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { addOrderItem } from "../api/add-order-item";
import { changeOrderItem } from "../api/change-order-item";
import { createOrder } from "../api/create-order";
import { getOrder } from "../api/get-order";
import { getOrderCustomer } from "../api/get-order-customer";
import { removeOrderItem } from "../api/remove-order-item";
import { searchProducts } from "../api/search-products";

const API = "http://localhost:3001";
// Created per call so the client uses the fetch MSW intercepts.
const client = () => createApiClient({ baseUrl: API });

const order = {
  id: 42,
  customerCode: "C0016",
  status: "DRAFT",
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
  updatedAt: "2026-12-02T15:08:00.000Z",
  canEdit: true,
};

const product = {
  code: "P0101",
  description: "Cabo flexível 2,5 mm",
  unit: "RL",
  listPriceCents: 18_990,
};

type Seen = { method: string; path: string; body: unknown };

/** Answers `answer` on any method of `path` and records the request. */
function capture(path: string, answer: JsonBodyType) {
  const seen: Seen = { method: "", path: "", body: undefined };
  server.use(
    http.all(`${API}${path}`, async ({ request }) => {
      seen.method = request.method;
      seen.path = new URL(request.url).pathname;
      const text = await request.text();
      seen.body = text ? JSON.parse(text) : undefined;
      return HttpResponse.json(answer);
    }),
  );
  return seen;
}

describe("F05 / US-005 order draft API calls", () => {
  it("creates or reopens the order of a customer", async () => {
    const seen = capture("/orders", order);

    await expect(createOrder(client(), "C0016")).resolves.toEqual(order);
    expect(seen).toEqual({
      method: "POST",
      path: "/orders",
      body: { customerCode: "C0016" },
    });
  });

  it("reads an order by id", async () => {
    const seen = capture("/orders/:id", order);

    await expect(getOrder(client(), 42)).resolves.toEqual(order);
    expect(seen.method).toBe("GET");
    expect(seen.path).toBe("/orders/42");
  });

  it("adds an item with its quantity", async () => {
    const seen = capture("/orders/:id/items", order);

    await expect(addOrderItem(client(), 42, "P0101", 1)).resolves.toEqual(
      order,
    );
    expect(seen).toEqual({
      method: "POST",
      path: "/orders/42/items",
      body: { productCode: "P0101", quantity: 1 },
    });
  });

  it("sets an item quantity by its encoded product code", async () => {
    const seen = capture("/orders/:id/items/:code", order);

    await expect(changeOrderItem(client(), 42, "P 01", 10)).resolves.toEqual(
      order,
    );
    expect(seen).toEqual({
      method: "PATCH",
      path: "/orders/42/items/P%2001",
      body: { quantity: 10 },
    });
  });

  it("removes an item by its encoded product code", async () => {
    const seen = capture("/orders/:id/items/:code", order);

    await expect(removeOrderItem(client(), 42, "P 01")).resolves.toEqual(order);
    expect(seen.method).toBe("DELETE");
    expect(seen.path).toBe("/orders/42/items/P%2001");
  });

  it("searches active products by the typed term", async () => {
    let q: string | null = null;
    server.use(
      http.get(`${API}/products`, ({ request }) => {
        q = new URL(request.url).searchParams.get("q");
        return HttpResponse.json({ items: [product] });
      }),
    );

    await expect(searchProducts(client(), "cabo")).resolves.toEqual([product]);
    expect(q).toBe("cabo");
  });

  it("reads the customer name, code, and status (F07 / US-007)", async () => {
    const seen = capture("/customers/:code", {
      code: "C0016",
      legalName: "Instaladora Garanhuns Ltda",
      status: "BLOCKED",
    });

    await expect(getOrderCustomer(client(), "C0016")).resolves.toEqual({
      code: "C0016",
      legalName: "Instaladora Garanhuns Ltda",
      status: "BLOCKED",
    });
    expect(seen.path).toBe("/customers/C0016");
  });

  it.each([
    ["an unknown status", { ...order, status: "LOST" }],
    ["a missing save time", { ...order, updatedAt: undefined }],
    ["a fractional total", { ...order, totalCents: 1.5 }],
  ])("rejects an order with %s", async (_case, answer) => {
    capture("/orders/:id", answer);

    await expect(getOrder(client(), 42)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("rejects a product without a price", async () => {
    server.use(
      http.get(`${API}/products`, () =>
        HttpResponse.json({ items: [{ ...product, listPriceCents: null }] }),
      ),
    );

    await expect(searchProducts(client(), "cabo")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
