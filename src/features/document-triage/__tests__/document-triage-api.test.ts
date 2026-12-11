import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { chooseCustomer } from "../api/choose-customer";
import { confirmOrder } from "../api/confirm-order";
import { getDocument } from "../api/get-document";
import { getDocumentFile } from "../api/get-document-file";
import { listDocuments } from "../api/list-documents";
import { saveContract } from "../api/save-contract";
import { uploadDocument } from "../api/upload-document";
import type { ContractBody } from "../types/document";
import {
  contractDetail,
  contractSummary,
  orderDetail,
  orderSummary,
  pricedItem,
  pricedOrderDetail,
} from "./document-fixtures";

const API = "http://localhost:3001";
// Created per call so the client uses the fetch MSW intercepts.
const client = () => createApiClient({ baseUrl: API });

/** A copy of a response object without one field. */
function without(value: object, field: string) {
  const copy: Record<string, unknown> = { ...value };
  delete copy[field];
  return copy;
}

const problem = (status: number, detail: string) =>
  HttpResponse.json(
    { type: "about:blank", title: "Error", status, detail, instance: "/x" },
    { status },
  );

describe("F18 / US-018 listing the documents", () => {
  it("returns the items in the order returned", async () => {
    server.use(
      http.get(`${API}/documents`, () =>
        HttpResponse.json({ items: [orderSummary, contractSummary] }),
      ),
    );

    await expect(listDocuments(client())).resolves.toEqual([
      orderSummary,
      contractSummary,
    ]);
  });

  it.each([
    ["an unknown status", { ...orderSummary, status: "DELETED" }],
    ["an unknown type", { ...orderSummary, type: "INVOICE" }],
    ["a missing file name", without(orderSummary, "fileName")],
    [
      "an upload time without a zone",
      {
        ...orderSummary,
        uploadedAt: "2026-12-08T13:15:00",
      },
    ],
  ])("refuses an item with %s", async (_case, item) => {
    server.use(
      http.get(`${API}/documents`, () => HttpResponse.json({ items: [item] })),
    );

    await expect(listDocuments(client())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe("F18 / US-018 uploading a PDF", () => {
  it("sends the file as the multipart field `file` and returns the new document", async () => {
    let contentType: string | null = null;
    let body = "";
    server.use(
      http.post(`${API}/documents`, async ({ request }) => {
        contentType = request.headers.get("Content-Type");
        body = await request.text();
        return HttpResponse.json(
          { id: 42, status: "RECEIVED" },
          { status: 201 },
        );
      }),
    );
    const file = new File(["%PDF-1.7"], "pedido.pdf", {
      type: "application/pdf",
    });

    await expect(uploadDocument(client(), file)).resolves.toEqual({
      id: 42,
      status: "RECEIVED",
    });
    expect(contentType).toMatch(/^multipart\/form-data; boundary=/);
    // jsdom's File loses its name and bytes through undici's FormData, so
    // the field and type are checked here and the real file in the e2e test.
    expect(body).toContain('name="file"');
    expect(body).toContain("Content-Type: application/pdf");
  });

  it("rejects with the status when the API refuses the file", async () => {
    server.use(
      http.post(`${API}/documents`, () =>
        problem(400, "The file must be a PDF"),
      ),
    );

    await expect(
      uploadDocument(client(), new File(["x"], "a.pdf")),
    ).rejects.toMatchObject({ name: "ApiError", status: 400 });
  });
});

describe("F18–F20 / US-018–US-020 reading a document", () => {
  it("returns an order document with its proposal", async () => {
    const detail = orderDetail();
    server.use(
      http.get(`${API}/documents/42`, () => HttpResponse.json(detail)),
    );

    await expect(getDocument(client(), 42)).resolves.toMatchObject(detail);
  });

  it("returns a contract document with its contract proposal", async () => {
    const detail = contractDetail();
    server.use(
      http.get(`${API}/documents/43`, () => HttpResponse.json(detail)),
    );

    await expect(getDocument(client(), 43)).resolves.toEqual(detail);
  });

  it("returns an order document already confirmed into an order (F19)", async () => {
    const detail = orderDetail({
      orderId: 310,
      orderConfirmedBy: { id: 2, name: "Carla Menezes" },
      orderConfirmedAt: "2026-12-08T13:15:00.000Z",
    });
    server.use(
      http.get(`${API}/documents/42`, () => HttpResponse.json(detail)),
    );

    await expect(getDocument(client(), 42)).resolves.toMatchObject(detail);
  });

  it.each([
    [
      "more than five customer options",
      orderDetail({
        customer: null,
        customerOptions: Array.from({ length: 6 }, (_, index) => ({
          code: `C${index}`,
          legalName: "Cliente",
          cnpj: "46042350000111",
          motivo: "CNPJ parecido",
          outsidePortfolio: false,
        })),
      }),
    ],
    [
      "an unknown alert kind",
      orderDetail({
        proposal: {
          ...orderDetail().proposal!,
          alerts: [{ kind: "SOMETHING", message: "x", productCode: null }],
        } as never,
      }),
    ],
    [
      "a fractional quantity",
      orderDetail({
        proposal: {
          ...orderDetail().proposal!,
          items: [{ ...orderDetail().proposal!.items[0], quantity: 1.5 }],
        },
      }),
    ],
    ["a missing run list", without(orderDetail(), "runs")],
    ["a missing proposal (design D7)", without(orderDetail(), "proposal")],
    [
      "a missing contract proposal (design D7)",
      without(orderDetail(), "contractProposal"),
    ],
    ["a missing order id", without(orderDetail(), "orderId")],
    ["a missing order confirmer", without(orderDetail(), "orderConfirmedBy")],
    [
      "a missing order confirmation time",
      without(orderDetail(), "orderConfirmedAt"),
    ],
    [
      "a confirmation time without an offset",
      orderDetail({ orderConfirmedAt: "2026-12-08T13:15:00" }),
    ],
  ])("refuses a detail with %s", async (_case, detail) => {
    server.use(
      http.get(`${API}/documents/42`, () => HttpResponse.json(detail)),
    );

    await expect(getDocument(client(), 42)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("rejects with 404 for a document the person cannot see (RN-08)", async () => {
    server.use(
      http.get(`${API}/documents/77`, () =>
        problem(404, "Document 77 was not found"),
      ),
    );

    await expect(getDocument(client(), 77)).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("F18 / US-018 reading the stored PDF", () => {
  it("returns the file as a PDF Blob", async () => {
    server.use(
      http.get(
        `${API}/documents/42/file`,
        () =>
          new HttpResponse("%PDF-1.7 bytes", {
            headers: { "Content-Type": "application/pdf" },
          }),
      ),
    );

    const blob = await getDocumentFile(client(), 42);

    expect(blob.type).toBe("application/pdf");
    await expect(blob.text()).resolves.toBe("%PDF-1.7 bytes");
  });

  it("rejects with the status when the file is not available", async () => {
    server.use(
      http.get(`${API}/documents/42/file`, () =>
        problem(404, "Document 42 was not found"),
      ),
    );

    await expect(getDocumentFile(client(), 42)).rejects.toBeInstanceOf(
      ApiError,
    );
  });
});

describe("F18 / US-018 choosing the customer", () => {
  it("sends the chosen code and returns the updated document", async () => {
    let sent: unknown;
    const chosen = orderDetail({ customerCode: "C-102" });
    server.use(
      http.patch(`${API}/documents/42/customer`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(chosen);
      }),
    );

    await expect(chooseCustomer(client(), 42, "C-102")).resolves.toEqual(
      chosen,
    );
    expect(sent).toEqual({ customerCode: "C-102" });
  });

  it.each([409, 422])("rejects with %i", async (status) => {
    server.use(
      http.patch(`${API}/documents/42/customer`, () =>
        problem(status, "Refused"),
      ),
    );

    await expect(chooseCustomer(client(), 42, "C-102")).rejects.toMatchObject({
      status,
    });
  });
});

describe("F19 / US-019 confirming the order", () => {
  const confirmed = {
    completedExisting: false,
    order: {
      id: 310,
      status: "DRAFT",
      source: "DOCUMENT",
      customerCode: "C0016",
      totalCents: 199_900,
      items: [
        {
          productCode: "P-100",
          description: "Cabo flexível 2,5 mm 100 m",
          unit: "RL",
          quantity: 10,
          unitPriceCents: 19_990,
          subtotalCents: 199_900,
        },
      ],
    },
  };

  it("sends the corrected items and returns the Draft order", async () => {
    let sent: unknown;
    server.use(
      http.post(`${API}/documents/42/order-draft`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(confirmed, { status: 201 });
      }),
    );
    const body = { items: [{ productCode: "P-100", quantity: 10 }] };

    await expect(confirmOrder(client(), 42, body)).resolves.toEqual(confirmed);
    expect(sent).toEqual(body);
  });

  it("refuses an answer without the order id", async () => {
    server.use(
      http.post(`${API}/documents/42/order-draft`, () =>
        HttpResponse.json({
          ...confirmed,
          order: without(confirmed.order, "id"),
        }),
      ),
    );

    await expect(
      confirmOrder(client(), 42, {
        items: [{ productCode: "P", quantity: 1 }],
      }),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it.each([404, 409, 422])("rejects with %i", async (status) => {
    server.use(
      http.post(`${API}/documents/42/order-draft`, () =>
        problem(status, "Refused"),
      ),
    );

    await expect(
      confirmOrder(client(), 42, {
        items: [{ productCode: "P", quantity: 1 }],
      }),
    ).rejects.toMatchObject({ status });
  });
});

describe("F20 / US-020 saving the contract", () => {
  const body: ContractBody = {
    number: "CT-2026-014",
    customerCode: "C0040",
    startDate: "2026-01-01",
    endDate: "2027-06-30",
    noticeDays: 60,
    autoRenewal: true,
    paymentTermDays: [30, 60, 90],
    minimumMonthlyVolumeCents: 1_500_000,
    hasAmendment: false,
    documentId: 43,
  };
  const saved = {
    ...body,
    id: 9,
    customerName: "Construtora Atlântico Ltda",
    noticeDeadline: "2027-05-01",
    status: "ON_TIME",
    createdBy: { id: 3, name: "Marina Costa" },
    createdAt: "2026-12-08T14:00:00.000Z",
  };

  it("posts the body to /contracts and returns the saved contract", async () => {
    let sent: unknown;
    server.use(
      http.post(`${API}/contracts`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(saved, { status: 201 });
      }),
    );

    await expect(saveContract(client(), body)).resolves.toEqual(saved);
    expect(sent).toEqual(body);
  });

  it.each([400, 403, 404, 409])("rejects with %i", async (status) => {
    server.use(http.post(`${API}/contracts`, () => problem(status, "Refused")));

    await expect(saveContract(client(), body)).rejects.toMatchObject({
      status,
    });
  });
});

describe("F25 / US-025 decoding advisory PDF and ERP prices (RN-05, RN-13)", () => {
  function respond(detail: object) {
    server.use(
      http.get(`${API}/documents/42`, () => HttpResponse.json(detail)),
    );
  }

  it("retains all the additive fields including zero and explicit nulls", async () => {
    const detail = pricedOrderDetail([
      pricedItem({ printedPriceCents: 0, erpPriceCents: 0 }),
      pricedItem({
        printedUnit: "m",
        unit: "RL",
        printedPriceCents: 320,
        printedPriceInErpUnitCents: 32_000,
        metresPerRoll: 100,
        erpPriceCents: 29_900,
      }),
      pricedItem({
        productCode: null,
        printedUnit: null,
        printedPriceCents: 0,
        erpPriceCents: null,
      }),
    ]);
    respond(detail);

    await expect(getDocument(client(), 42)).resolves.toEqual(detail);
  });

  it("retains an explicit null printed total when a line price is missing", async () => {
    const detail = pricedOrderDetail([pricedItem({ printedPriceCents: null })]);
    respond(detail);

    await expect(getDocument(client(), 42)).resolves.toEqual(detail);
  });

  it("supports legacy omissions while retaining the original prices and total", async () => {
    const legacy = orderDetail();
    respond(legacy);

    const detail = await getDocument(client(), 42);
    expect(detail).toMatchObject(legacy);
    expect(detail.proposal).toHaveProperty("printedTotalCents", null);
    for (const item of detail.proposal!.items) {
      expect(item).toMatchObject({
        printedUnit: null,
        printedPriceInErpUnitCents: null,
        metresPerRoll: null,
        erpPriceCents: null,
        priceDifferenceCents: null,
      });
    }
  });

  it.each([
    ["printedUnit", 10],
    ["printedPriceInErpUnitCents", 1.5],
    ["metresPerRoll", "100"],
    ["erpPriceCents", 1.5],
    ["priceDifferenceCents", "-5"],
    ["printedTotalCents", 0.5],
  ])("refuses an invalid %s", async (field, value) => {
    const detail = pricedOrderDetail();
    respond({
      ...detail,
      proposal:
        field === "printedTotalCents"
          ? { ...detail.proposal, printedTotalCents: value }
          : {
              ...detail.proposal,
              items: [{ ...detail.proposal.items[0], [field]: value }],
            },
    });

    await expect(getDocument(client(), 42)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
