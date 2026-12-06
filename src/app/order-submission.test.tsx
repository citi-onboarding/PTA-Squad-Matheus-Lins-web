import { QueryClientProvider } from "@tanstack/react-query";
import {
  configure,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { ApiClientProvider } from "@/shared/lib/api/api-client-context";
import { createBrowserApiClient } from "@/shared/lib/api/client";
import {
  clearSessionToken,
  setSessionToken,
} from "@/shared/lib/auth/session-token";
import { reais } from "@/shared/lib/brl";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { routes } from "./router";

const API = "http://localhost:3001";
const REVIEW = "3f0c2b4e-8a1d-4c3e-9b7a-2d5e6f708192";
const STUCK =
  "Não refaça este pedido. O envio pode ter chegado ao ERP. Fale com a gerência para conferir antes de montar outro.";
const SENDING_NOTICE =
  "Não feche nem recarregue: o envio continua e não cria pedido em dobro";

/** `reais` uses a no-break space, which Testing Library collapses on screen. */
const money = (cents: number) => reais(cents).replace(/\s/g, " ");

const synced = {
  lastSuccessAt: "2026-12-02T15:00:00.000Z",
  lastAttemptAt: "2026-12-02T15:00:00.000Z",
  lastResult: "SUCCESS",
};

/** The stored order #42 for C0016: 3 × P0101 at R$ 189,90. */
let status: string;
let quantity: number;
let unitPriceCents: number;
let available: number;
let customerStatus: string;
/** What the API reports; false for a portfolio order of someone else (F09). */
let canEdit: boolean;
let submitBodies: unknown[];
let orderReads: number;
/** Answers of the next submissions, in order; the default accepts the order. */
let answers: Array<() => Response | Promise<Response>>;

function order() {
  const totalCents = quantity * unitPriceCents;
  return {
    id: 42,
    customerCode: "C0016",
    status,
    items:
      quantity === 0
        ? []
        : [
            {
              productCode: "P0101",
              description: "Cabo flexível 2,5 mm",
              unit: "RL",
              quantity,
              unitPriceCents,
              subtotalCents: totalCents,
            },
          ],
    totalCents,
    availableLimitCents: available,
    excessCents: Math.max(0, totalCents - available),
    updatedAt: "2026-12-02T15:08:00.000Z",
    // The backend F09 fields: the order screen reads canEdit, the detail all.
    customerName: "Instaladora Garanhuns Ltda",
    source: "PORTAL",
    erpOrderNumber: status === "SENT_TO_ERP" ? 4321 : null,
    createdAt: "2026-12-02T15:00:00.000Z",
    createdBy: { id: 1, name: "Patrícia Lins" },
    canEdit,
  };
}

function accepted() {
  status = "SENT_TO_ERP";
  return HttpResponse.json({
    id: 42,
    status: "SENT_TO_ERP",
    erpOrderNumber: 4321,
  });
}

/** A backend Problem Details answer that also moves the stored order to `next`. */
function problem(
  httpStatus: number,
  code: string,
  extra: Record<string, unknown> = {},
  next?: string,
) {
  return () => {
    if (next) status = next;
    return HttpResponse.json(
      {
        type: "about:blank",
        title: "Order submission",
        status: httpStatus,
        detail: "Detalhe da API.",
        instance: "/orders/42/submit",
        requestId: "req-1",
        code,
        ...extra,
      },
      {
        status: httpStatus,
        headers: { "Content-Type": "application/problem+json" },
      },
    );
  };
}

beforeAll(() => configure({ asyncUtilTimeout: 3_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

beforeEach(() => {
  status = "DRAFT";
  quantity = 3;
  unitPriceCents = 18_990;
  available = 250_000;
  customerStatus = "ACTIVE";
  canEdit = true;
  submitBodies = [];
  orderReads = 0;
  answers = [];
  server.use(
    http.get(`${API}/auth/me`, () =>
      HttpResponse.json({
        id: 1,
        name: "Patrícia Lins",
        email: "p@x.test",
        role: "SELLER",
      }),
    ),
    http.get(`${API}/sync/status`, () =>
      HttpResponse.json({
        customers: synced,
        products: synced,
        receivables: synced,
      }),
    ),
    http.get(`${API}/customers/:code`, ({ params }) =>
      HttpResponse.json({
        code: params.code,
        legalName: "Instaladora Garanhuns Ltda",
        cnpj: "46042350000111",
        city: "Garanhuns",
        state: "PE",
        sellerCode: "Patrícia Lins",
        status: customerStatus,
        availableLimitCents: available,
      }),
    ),
    http.get(`${API}/products`, () => HttpResponse.json({ items: [] })),
    http.get(`${API}/orders/42/history`, () =>
      HttpResponse.json({ items: [] }),
    ),
    http.get(`${API}/orders/42`, () => {
      orderReads += 1;
      return HttpResponse.json(order());
    }),
    http.post(`${API}/orders/42/submit`, async ({ request }) => {
      submitBodies.push(await request.json());
      const next = answers.shift();
      return next ? next() : accepted();
    }),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
});

async function openOrder() {
  setSessionToken("token-seller");
  const client = createBrowserApiClient({ baseUrl: API });
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  });
  const router = createMemoryRouter(routes, {
    initialEntries: ["/pedidos/42"],
  });
  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={client}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
  await screen.findByText(/^(Rascunho|Pedido) #42/);
  return { router, user: userEvent.setup() };
}

const sendButton = () => screen.getByRole("button", { name: "Enviar ao ERP" });
const retryButton = () =>
  screen.findByRole("button", { name: "Tentar de novo" });

/** No control may offer to build the order again (RN-07). */
function expectNoRebuild() {
  expect(
    screen.queryByRole("button", { name: /novo pedido|montar/i }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: /novo pedido|montar/i }),
  ).not.toBeInTheDocument();
}

describe("F07 / US-007 sending an order to the ERP", () => {
  it("shows Enviando, then the ERP number on the order detail", async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    answers.push(async () => {
      await held;
      return accepted();
    });
    const { router, user } = await openOrder();

    await user.click(sendButton());

    expect(
      await screen.findByRole("button", { name: "Enviando ao ERP…" }),
    ).toBeDisabled();
    expect(screen.getByText(SENDING_NOTICE)).toBeInTheDocument();

    release();

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/pedidos/42/detalhes"),
    );
    // The router state moves before React commits the new route, and the
    // builder also has the heading "Pedido #42". The notice arrives with the
    // route commit, so wait for it before looking for the detail heading.
    expect(
      await screen.findByText("Pedido enviado ao ERP: nº 4321"),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedido #42" }),
    ).toBeInTheDocument();
    expect(submitBodies).toEqual([{}]);
  });

  it("sends one request for two quick clicks", async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    answers.push(async () => {
      await held;
      return accepted();
    });
    const { user } = await openOrder();

    const button = sendButton();
    await user.dblClick(button);
    release();

    await screen.findByText("Pedido enviado ao ERP: nº 4321");
    expect(submitBodies).toHaveLength(1);
  });

  it("waits for a quantity change still saving and sends the saved order", async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    const events: string[] = [];
    server.use(
      http.patch(`${API}/orders/42/items/:code`, async ({ request }) => {
        events.push("change");
        await held;
        ({ quantity } = (await request.json()) as { quantity: number });
        events.push("saved");
        return HttpResponse.json(order());
      }),
      http.post(`${API}/orders/42/submit`, async ({ request }) => {
        events.push(`submit with ${String(quantity)}`);
        submitBodies.push(await request.json());
        return accepted();
      }),
    );
    const { user } = await openOrder();

    const field = screen.getByRole("textbox", {
      name: "Quantidade de P0101",
    });
    await user.clear(field);
    await user.type(field, "10");
    // Leaving the field saves the change; the same click asks to send.
    await user.click(sendButton());

    await waitFor(() => expect(events).toEqual(["change"]));
    release();

    expect(
      await screen.findByText("Pedido enviado ao ERP: nº 4321"),
    ).toBeInTheDocument();
    expect(events).toEqual(["change", "saved", "submit with 10"]);
    expect(submitBodies).toHaveLength(1);
  });

  it("does not send when the change still saving fails", async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.patch(`${API}/orders/42/items/:code`, async () => {
        await held;
        return HttpResponse.json({ status: 409 }, { status: 409 });
      }),
    );
    const { user } = await openOrder();

    const field = screen.getByRole("textbox", {
      name: "Quantidade de P0101",
    });
    await user.clear(field);
    await user.type(field, "10");
    await user.click(sendButton());
    release();

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Enviar ao ERP" }),
      ).toBeEnabled(),
    );
    expect(submitBodies).toEqual([]);
  });

  it("disables Enviar for an empty order", async () => {
    quantity = 0;
    await openOrder();

    expect(sendButton()).toBeDisabled();
  });

  it("disables Enviar for an order over the available limit", async () => {
    available = 10_000;
    await openOrder();

    expect(sendButton()).toBeDisabled();
  });
});

describe("F07 / RN-12 price changed in the ERP", () => {
  it("shows the changed items and the new total and sends only after Confirmar", async () => {
    answers.push(
      problem(409, "PRICE_CHANGED", {
        priceReviewId: REVIEW,
        changes: [
          {
            productCode: "P0101",
            oldUnitPriceCents: 18_990,
            newUnitPriceCents: 19_990,
          },
        ],
        totalCents: 59_970,
      }),
    );
    const { user } = await openOrder();

    await user.click(sendButton());

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Cabo flexível 2,5 mm");
    expect(dialog).toHaveTextContent(money(18_990));
    expect(dialog).toHaveTextContent(money(19_990));
    expect(dialog).toHaveTextContent(money(59_970));
    expect(submitBodies).toHaveLength(1);

    await user.click(within(dialog).getByRole("button", { name: "Confirmar" }));

    expect(
      await screen.findByText("Pedido enviado ao ERP: nº 4321"),
    ).toBeInTheDocument();
    expect(submitBodies).toEqual([
      {},
      { confirmPrices: true, priceReviewId: REVIEW },
    ]);
  });
});

describe("F07 / US-007 blocked submission", () => {
  it("shows the available limit, the total, and the excess", async () => {
    answers.push(
      problem(
        422,
        "CREDIT_LIMIT_EXCEEDED",
        {
          reason: "CREDIT_LIMIT_EXCEEDED",
          availableLimitCents: 50_000,
          totalCents: 56_970,
          excessCents: 6_970,
        },
        "CREDIT_BLOCKED",
      ),
    );
    const { user } = await openOrder();

    await user.click(sendButton());

    const excess = await screen.findByText(
      `Passou ${money(6_970)} do limite disponível`,
    );
    const block = excess.closest("[role=alert]") ?? excess;
    expect(block).toHaveTextContent(money(50_000));
    expect(block).toHaveTextContent(money(56_970));
    expect(block).toHaveTextContent(money(6_970));
    expect(
      screen.getByRole("textbox", { name: "Quantidade de P0101" }),
    ).toBeInTheDocument();
  });

  it("shows the customer status and the reason in Portuguese and sends nothing else", async () => {
    customerStatus = "BLOCKED";
    answers.push(
      problem(422, "CUSTOMER_NOT_ACTIVE", {
        reason: "CUSTOMER_NOT_ACTIVE",
        detail: "The customer is not active.",
      }),
    );
    const { user } = await openOrder();

    await user.click(sendButton());

    expect(
      await screen.findByText(
        "Cliente Bloqueado: o pedido não foi enviado. O ERP só aceita pedidos de clientes ativos.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/The customer is not active/),
    ).not.toBeInTheDocument();
    expect(submitBodies).toHaveLength(1);
  });

  it("says the ERP could not confirm the order now", async () => {
    answers.push(
      problem(422, "ERP_UNAVAILABLE", {
        reason: "ERP_UNAVAILABLE",
        totalCents: 56_970,
        availableLimitCents: null,
        excessCents: null,
      }),
    );
    const { user } = await openOrder();

    await user.click(sendButton());

    expect(
      await screen.findByText(/O ERP não conseguiu conferir o pedido agora/),
    ).toBeInTheDocument();
    expect(sendButton()).toBeInTheDocument();
  });

  it("says the seller lost access to the customer", async () => {
    answers.push(problem(403, "FORBIDDEN"));
    const { user } = await openOrder();

    await user.click(sendButton());

    expect(
      await screen.findByText("Você não tem mais acesso a este cliente."),
    ).toBeInTheDocument();
  });
});

describe("F07 / US-007 refusal by the ERP", () => {
  it("shows the reason in Portuguese and returns to building", async () => {
    answers.push(problem(422, "ERP_REFUSED", {}, "DRAFT"));
    const { user } = await openOrder();

    await user.click(sendButton());

    expect(await screen.findByText("Detalhe da API.")).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Quantidade de P0101" }),
    ).toBeEnabled();
  });

  it("asks to adjust the items when a product is no longer offered", async () => {
    answers.push(problem(422, "INVALID_PRODUCT"));
    const { user } = await openOrder();

    await user.click(sendButton());

    expect(
      await screen.findByText(
        "Um produto do pedido não está mais disponível no ERP. Ajuste os itens e envie de novo.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Quantidade de P0101" }),
    ).toBeEnabled();
  });
});

describe("F07 / RN-07 submission error and stuck order", () => {
  it("retries the same order after a submission error", async () => {
    answers.push(problem(502, "SUBMIT_ERROR", {}, "SUBMIT_ERROR"));
    const { user } = await openOrder();

    await user.click(sendButton());
    expect(
      await screen.findByText("Não foi possível confirmar o envio ao ERP."),
    ).toBeInTheDocument();
    expectNoRebuild();

    await user.click(await retryButton());

    expect(
      await screen.findByText("Pedido enviado ao ERP: nº 4321"),
    ).toBeInTheDocument();
    expect(submitBodies).toEqual([{}, {}]);
  });

  it("keeps Tentar de novo and shows the stuck warning when the retry fails again", async () => {
    answers.push(
      problem(502, "SUBMIT_ERROR", {}, "SUBMIT_ERROR"),
      problem(502, "SUBMIT_ERROR", {}, "SUBMIT_ERROR"),
    );
    const { user } = await openOrder();

    await user.click(sendButton());
    await user.click(await retryButton());

    expect(await screen.findByText(STUCK)).toBeInTheDocument();
    expect(await retryButton()).toBeEnabled();
    expectNoRebuild();
  });

  it("reads an order reopened in SUBMITTING and shows the stuck warning", async () => {
    status = "SUBMITTING";
    await openOrder();

    expect(await screen.findByText("Enviando ao ERP…")).toBeInTheDocument();
    expect(screen.getByText(STUCK)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
    expectNoRebuild();
    expect(submitBodies).toEqual([]);
  });

  it("offers Tentar de novo for an order reopened in SUBMIT_ERROR without sending it", async () => {
    status = "SUBMIT_ERROR";
    const { user } = await openOrder();

    const retry = await retryButton();
    expect(submitBodies).toEqual([]);

    await user.click(retry);

    expect(
      await screen.findByText("Pedido enviado ao ERP: nº 4321"),
    ).toBeInTheDocument();
    expect(submitBodies).toEqual([{}]);
  });

  it("opens a manager's SUBMIT_ERROR order read-only for the seller, without Tentar de novo (F09)", async () => {
    status = "SUBMIT_ERROR";
    canEdit = false;
    await openOrder();

    expect(
      screen.getByText(
        "Você pode ver este pedido, mas só quem o criou ou a gerência pode alterá-lo.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
    expect(submitBodies).toEqual([]);
  });

  it("reads the order again after a conflict and shows the stuck warning", async () => {
    answers.push(problem(409, "SUBMITTING", {}, "SUBMITTING"));
    const { user } = await openOrder();
    const readsBefore = orderReads;

    await user.click(sendButton());

    expect(await screen.findByText(STUCK)).toBeInTheDocument();
    expect(orderReads).toBeGreaterThan(readsBefore);
    expectNoRebuild();
    expect(submitBodies).toHaveLength(1);
  });

  it.each([
    [
      "INVALID_ITEMS",
      "The order must contain valid distinct items.",
      "O pedido precisa ter itens válidos e sem repetição. Ajuste os itens e envie de novo.",
    ],
    [
      "INVALID_AMOUNTS",
      "The order amount exceeds the supported range.",
      "O valor do pedido passou do máximo aceito. Ajuste os itens e envie de novo.",
    ],
    [
      "SOMETHING_NEW",
      "Something the screen does not know.",
      "O pedido não foi aceito. Ajuste os itens e envie de novo.",
    ],
  ])(
    "shows a Portuguese text for %s, never the API text",
    async (code, detail, text) => {
      answers.push(problem(422, code, { detail }));
      const { user } = await openOrder();

      await user.click(sendButton());

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(screen.queryByText(detail)).not.toBeInTheDocument();
      expect(
        screen.getByRole("textbox", { name: "Quantidade de P0101" }),
      ).toBeEnabled();
    },
  );
});
