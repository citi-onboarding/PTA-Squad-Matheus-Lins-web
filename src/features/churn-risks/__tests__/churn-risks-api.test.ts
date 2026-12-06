import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { listChurnRisks } from "../api/list-churn-risks";
import { recordContact } from "../api/record-contact";

const API = "http://localhost:3001";
// Created per call so the client uses the fetch MSW intercepts.
const client = () => createApiClient({ baseUrl: API });

/** An item in the shape of the backend `ChurnRiskItem` (#24). */
const item = {
  customerCode: "C0016",
  customerName: "Instaladora Garanhuns Ltda",
  segment: "Instaladora",
  seller: { code: "V01", name: "Patrícia Lins" },
  band: "HIGH",
  probability: 0.91,
  mainReason: "Sem compras há 120 dias",
  calculatedAt: "2026-12-01T09:00:00.000Z",
  lastPurchaseAt: "2026-08-03T13:00:00.000Z",
  revenueLast12MonthsCents: 1_234_567,
  lastContact: {
    contactedAt: "2026-12-04T17:30:00.000Z",
    user: { id: 1, name: "Patrícia Lins" },
    note: "Ligou, vai comprar na semana que vem",
  },
};

const contact = {
  id: 12,
  customerCode: "C0016",
  contactedAt: "2026-12-06T17:30:00.000Z",
  note: "Ligou",
  user: { id: 3, name: "Marina Costa" },
};

/** A copy of a response object without one field. */
function without(value: Record<string, unknown>, field: string) {
  const copy = { ...value };
  delete copy[field];
  return copy;
}

function answerList(body: unknown, seen?: URLSearchParams[]) {
  server.use(
    http.get(`${API}/churn-risks`, ({ request }) => {
      seen?.push(new URL(request.url).searchParams);
      return HttpResponse.json(body as never);
    }),
  );
}

describe("F27 / US-027 listing the customers at risk", () => {
  it("returns the items of a response in the #24 shape, in the order returned", async () => {
    const second = {
      ...item,
      customerCode: "C0025",
      band: "MEDIUM",
      probability: 0.62,
      seller: { code: "V02", name: null },
      lastPurchaseAt: null,
      revenueLast12MonthsCents: 0,
      lastContact: null,
    };
    answerList({ items: [item, second] });

    await expect(listChurnRisks(client(), {})).resolves.toEqual([item, second]);
  });

  it("sends no band for high and medium, and the chosen band, seller, and segment otherwise", async () => {
    const seen: URLSearchParams[] = [];
    answerList({ items: [] }, seen);

    await listChurnRisks(client(), {});
    await listChurnRisks(client(), {
      band: "LOW",
      sellerCode: "V01",
      segment: "Construtora",
    });

    expect([...(seen[0]?.keys() ?? [])]).toEqual([]);
    expect(Object.fromEntries(seen[1] ?? [])).toEqual({
      band: "LOW",
      sellerCode: "V01",
      segment: "Construtora",
    });
  });

  it.each([
    ["an unknown band", { ...item, band: "CRITICAL" }],
    ["a probability above 1", { ...item, probability: 1.2 }],
    [
      "revenue that is not integer cents",
      { ...item, revenueLast12MonthsCents: 10.5 },
    ],
    ["a missing last contact field", without(item, "lastContact")],
    [
      "a calculation time without an offset",
      { ...item, calculatedAt: "2026-12-01T09:00:00" },
    ],
  ])("rejects an item with %s", async (_case, bad) => {
    answerList({ items: [bad] });

    await expect(listChurnRisks(client(), {})).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe("F27 / US-027 recording a contact", () => {
  it("posts the trimmed note to the customer's encoded path and returns the contact", async () => {
    let path = "";
    let body: unknown;
    server.use(
      http.post(`${API}/churn-risks/:code/contacts`, async ({ request }) => {
        path = new URL(request.url).pathname;
        body = await request.json();
        return HttpResponse.json(contact, { status: 201 });
      }),
    );

    await expect(recordContact(client(), "C 16", "  Ligou  ")).resolves.toEqual(
      contact,
    );
    expect(path).toBe("/churn-risks/C%2016/contacts");
    expect(body).toEqual({ note: "Ligou" });
  });

  it("sends a blank note as null", async () => {
    let body: unknown;
    server.use(
      http.post(`${API}/churn-risks/:code/contacts`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...contact, note: null }, { status: 201 });
      }),
    );

    await recordContact(client(), "C0016", "   ");
    expect(body).toEqual({ note: null });
  });

  it("rejects a contact outside the contract", async () => {
    server.use(
      http.post(`${API}/churn-risks/:code/contacts`, () =>
        HttpResponse.json({ ...contact, user: null }, { status: 201 }),
      ),
    );

    await expect(recordContact(client(), "C0016", "")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("rejects with the status when the API refuses", async () => {
    server.use(
      http.post(`${API}/churn-risks/:code/contacts`, () =>
        HttpResponse.json(
          { status: 404, detail: "Customer not found" },
          { status: 404 },
        ),
      ),
    );

    const error: unknown = await recordContact(client(), "C0099", "").catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
  });
});
