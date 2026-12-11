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

// F08 / US-008, PM decision 2026-12-11 (design D8): the order builder's
// over-limit block forwards the order to finance. The limit is recalculated
// first, without a send, through `POST /customers/:code/refresh`; the send
// that credit-blocks a draft is the F07 `POST /orders/:id/submit`; the forward
// is backend #34's `POST /orders/:id/forward-to-finance`.

const API = "http://localhost:3001";
const REVIEW = "3f0c2b4e-8a1d-4c3e-9b7a-2d5e6f708192";
const JUSTIFICATION = "Cliente antigo, sempre pagou em dia.";

/** `reais` uses a no-break space, which Testing Library collapses on screen. */
const money = (cents: number) => reais(cents).replace(/\s/g, " ");

const synced = {
  lastSuccessAt: "2026-12-02T15:00:00.000Z",
  lastAttemptAt: "2026-12-02T15:00:00.000Z",
  lastResult: "SUCCESS",
};

/** The stored order #42 for C0016: 3 × P0101 at R$ 189,90 = R$ 569,70. */
let status: string;
let quantity: number;
let available: number;
let justification: string | null;
let submitBodies: unknown[];
let forwardBodies: unknown[];
/** The available limit the ERP gives on the next refresh; none keeps it. */
let refreshedAvailable: number | null;
let refreshCalls: number;
let refreshFails: boolean;
/** Answers of the next submissions, in order; the default accepts the order. */
let answers: Array<() => Response>;
/** The answer of the next forward; the default forwards the order. */
let forwardFails: boolean;

const PRICE = 18_990;
const COVERED =
  "O limite atualizado cobre este pedido. Você já pode enviar ao ERP.";
const CHECK_FAILED =
  "Não foi possível conferir o limite no ERP agora. Nada foi enviado. Tente de novo em alguns minutos.";
const TOTAL = 3 * PRICE;

function order() {
  const total = quantity * PRICE;
  return {
    id: 42,
    customerCode: "C0016",
    status,
    items: [
      {
        productCode: "P0101",
        description: "Cabo flexível 2,5 mm",
        unit: "RL",
        quantity,
        unitPriceCents: PRICE,
        subtotalCents: total,
      },
    ],
    totalCents: total,
    availableLimitCents: available,
    excessCents: Math.max(0, total - available),
    updatedAt: "2026-12-02T15:08:00.000Z",
    customerName: "Instaladora Garanhuns Ltda",
    source: "PORTAL",
    erpOrderNumber: status === "SENT_TO_ERP" ? 4321 : null,
    createdAt: "2026-12-02T15:00:00.000Z",
    createdBy: { id: 1, name: "Patrícia Lins" },
    canEdit: status === "DRAFT" || status === "CREDIT_BLOCKED",
    forwardJustification: justification,
    refusalReason: null,
  };
}

function problem(
  httpStatus: number,
  code: string,
  extra: Record<string, unknown> = {},
  next?: string,
) {
  return () => {
    if (next) status = next;
    return HttpResponse.json(
      { status: httpStatus, detail: "Detalhe da API.", code, ...extra },
      {
        status: httpStatus,
        headers: { "Content-Type": "application/problem+json" },
      },
    );
  };
}

/** The F06 answer of a send above the refreshed limit: the order is blocked. */
const creditBlock = problem(
  422,
  "CREDIT_LIMIT_EXCEEDED",
  {
    reason: "CREDIT_LIMIT_EXCEEDED",
    availableLimitCents: 50_000,
    totalCents: TOTAL,
    excessCents: TOTAL - 50_000,
  },
  "CREDIT_BLOCKED",
);

beforeAll(() => configure({ asyncUtilTimeout: 3_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

beforeEach(() => {
  status = "DRAFT";
  quantity = 3;
  // Below the total: the builder shows "Passou R$ 69,70 do limite disponível".
  available = 50_000;
  justification = null;
  submitBodies = [];
  forwardBodies = [];
  refreshedAvailable = null;
  refreshCalls = 0;
  refreshFails = false;
  answers = [];
  forwardFails = false;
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
        status: "ACTIVE",
        availableLimitCents: available,
      }),
    ),
    http.post(`${API}/customers/:code/refresh`, ({ params }) => {
      refreshCalls += 1;
      if (refreshFails)
        return HttpResponse.json({ status: 503 }, { status: 503 });
      if (refreshedAvailable !== null) available = refreshedAvailable;
      return HttpResponse.json({
        code: params.code,
        legalName: "Instaladora Garanhuns Ltda",
        status: "ACTIVE",
        availableLimitCents: available,
      });
    }),
    http.get(`${API}/products`, () => HttpResponse.json({ items: [] })),
    http.get(`${API}/orders/42/history`, () =>
      HttpResponse.json({ items: [] }),
    ),
    http.get(`${API}/orders/42`, () => HttpResponse.json(order())),
    http.post(`${API}/orders/42/submit`, async ({ request }) => {
      submitBodies.push(await request.json());
      const next = answers.shift();
      if (next) return next();
      status = "SENT_TO_ERP";
      return HttpResponse.json({
        id: 42,
        status: "SENT_TO_ERP",
        erpOrderNumber: 4321,
      });
    }),
    http.post(`${API}/orders/42/forward-to-finance`, async ({ request }) => {
      const body = (await request.json()) as { justification: string };
      forwardBodies.push(body);
      if (forwardFails)
        return HttpResponse.json({ status: 500 }, { status: 500 });
      if (status !== "CREDIT_BLOCKED")
        return HttpResponse.json({ status: 409 }, { status: 409 });
      status = "AWAITING_FINANCE";
      justification = body.justification;
      return HttpResponse.json(order());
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
  await screen.findByText(
    `Passou ${money(TOTAL - 50_000)} do limite disponível`,
  );
  return { router, user: userEvent.setup() };
}

/** Opens the builder's forward dialog and confirms `text` as justification. */
async function forwardWith(text: string) {
  const { router, user } = await openOrder();
  await user.click(
    screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
  );
  const dialog = await screen.findByRole("dialog", {
    name: "Encaminhar ao financeiro",
  });
  if (text)
    await user.type(within(dialog).getByLabelText("Justificativa"), text);
  await user.click(within(dialog).getByRole("button", { name: "Encaminhar" }));
  return { router, user, dialog };
}

describe("F08 / US-008 forwarding an over-limit order from the order builder", () => {
  it("keeps Enviar disabled and offers the forward in the limit block", async () => {
    await openOrder();

    expect(
      screen.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    ).toBeEnabled();
  });

  it("sends a draft, which the API credit-blocks, then forwards it and opens the detail", async () => {
    answers = [creditBlock];
    const { router } = await forwardWith(`  ${JUSTIFICATION}  `);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/pedidos/42/detalhes");
    });
    expect(refreshCalls).toBe(1);
    expect(submitBodies).toEqual([{}]);
    expect(forwardBodies).toEqual([{ justification: JUSTIFICATION }]);
    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    expect(
      await within(summary).findByText("Aguardando financeiro"),
    ).toBeInTheDocument();
  });

  it.each(["DRAFT", "CREDIT_BLOCKED"])(
    "sends and forwards nothing when the refreshed limit covers a %s order, and enables Enviar",
    async (initial) => {
      status = initial;
      refreshedAvailable = 250_000;
      const { router } = await forwardWith(JUSTIFICATION);

      expect(await screen.findByText(COVERED)).toBeInTheDocument();
      expect(
        screen.queryByRole("dialog", { name: "Encaminhar ao financeiro" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Enviar ao ERP" }),
      ).toBeEnabled();
      // Lets a send or forward that the confirm started reach the API.
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(refreshCalls).toBe(1);
      expect(submitBodies).toEqual([]);
      expect(forwardBodies).toEqual([]);
      expect(router.state.location.pathname).toBe("/pedidos/42");
    },
  );

  it("sends and forwards nothing when the limit cannot be checked in the ERP", async () => {
    refreshFails = true;
    const { router } = await forwardWith(JUSTIFICATION);

    expect(await screen.findByText(CHECK_FAILED)).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(submitBodies).toEqual([]);
    expect(forwardBodies).toEqual([]);
    expect(router.state.location.pathname).toBe("/pedidos/42");
    expect(
      screen.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeDisabled();
  });

  it("forwards an order already credit-blocked without sending it again", async () => {
    status = "CREDIT_BLOCKED";
    const { router } = await forwardWith(JUSTIFICATION);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/pedidos/42/detalhes");
    });
    expect(refreshCalls).toBe(1);
    expect(submitBodies).toEqual([]);
    expect(forwardBodies).toEqual([{ justification: JUSTIFICATION }]);
  });

  // Residual risk accepted by the PM on 2026-12-11: the limit grows in the ERP
  // between the check and the send, so the send goes through (RN-03 holds).
  it("forwards nothing when the ERP accepts the send after the check, and shows the sent order", async () => {
    const { router } = await forwardWith(JUSTIFICATION);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/pedidos/42/detalhes");
    });
    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    expect(
      await within(summary).findByText("Enviado ao ERP"),
    ).toBeInTheDocument();
    expect(submitBodies).toEqual([{}]);
    expect(forwardBodies).toEqual([]);
  });

  it("forwards nothing when the price changed, and shows the price dialog", async () => {
    answers = [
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
    ];
    await forwardWith(JUSTIFICATION);

    expect(
      await screen.findByRole("dialog", { name: "Preços atualizados no ERP" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Encaminhar ao financeiro" }),
    ).not.toBeInTheDocument();
    expect(forwardBodies).toEqual([]);
  });

  it("waits for a quantity change still saving before it sends and forwards", async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    const events: string[] = [];
    answers = [creditBlock];
    server.use(
      http.patch(`${API}/orders/42/items/:code`, async ({ request }) => {
        events.push("change");
        await held;
        const { quantity } = (await request.json()) as { quantity: number };
        events.push(`saved ${String(quantity)}`);
        return HttpResponse.json(order());
      }),
      http.post(`${API}/customers/:code/refresh`, () => {
        events.push("refresh");
        return HttpResponse.json({
          code: "C0016",
          legalName: "Instaladora Garanhuns Ltda",
          status: "ACTIVE",
        });
      }),
      http.post(`${API}/orders/42/submit`, async ({ request }) => {
        events.push("submit");
        submitBodies.push(await request.json());
        return answers.shift()?.() ?? HttpResponse.json({}, { status: 500 });
      }),
    );
    const { router, user } = await openOrder();

    const field = screen.getByRole("textbox", {
      name: "Quantidade de P0101",
    });
    await user.clear(field);
    await user.type(field, "10");
    // Leaving the field saves the change; the same click opens the dialog.
    await user.click(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Encaminhar ao financeiro",
    });
    await user.type(
      within(dialog).getByLabelText("Justificativa"),
      JUSTIFICATION,
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Encaminhar" }),
    );

    await waitFor(() => expect(events).toEqual(["change"]));
    expect(forwardBodies).toEqual([]);
    release();

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/pedidos/42/detalhes");
    });
    expect(events).toEqual(["change", "saved 10", "refresh", "submit"]);
    expect(forwardBodies).toEqual([{ justification: JUSTIFICATION }]);
  });

  it.each(["DRAFT", "CREDIT_BLOCKED"])(
    "sends and forwards nothing when a pending change brings a %s order within the limit",
    async (initial) => {
      status = initial;
      let release!: () => void;
      const held = new Promise<void>((resolve) => (release = resolve));
      server.use(
        http.patch(`${API}/orders/42/items/:code`, async ({ request }) => {
          await held;
          ({ quantity } = (await request.json()) as { quantity: number });
          return HttpResponse.json(order());
        }),
      );
      const { router, user } = await openOrder();

      // 2 × R$ 189,90 = R$ 379,80, within the R$ 500,00 limit once saved.
      const field = screen.getByRole("textbox", {
        name: "Quantidade de P0101",
      });
      await user.clear(field);
      await user.type(field, "2");
      await user.click(
        screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
      );
      const dialog = await screen.findByRole("dialog", {
        name: "Encaminhar ao financeiro",
      });
      await user.type(
        within(dialog).getByLabelText("Justificativa"),
        JUSTIFICATION,
      );
      await user.click(
        within(dialog).getByRole("button", { name: "Encaminhar" }),
      );
      release();

      await waitFor(() => {
        expect(
          screen.queryByRole("dialog", { name: "Encaminhar ao financeiro" }),
        ).not.toBeInTheDocument();
      });
      // Lets a send or forward that the confirm started reach the API.
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(refreshCalls).toBe(0);
      expect(submitBodies).toEqual([]);
      expect(forwardBodies).toEqual([]);
      expect(router.state.location.pathname).toBe("/pedidos/42");
      expect(
        screen.getByRole("button", { name: "Enviar ao ERP" }),
      ).toBeEnabled();
    },
  );

  it("keeps the dialog with the forward message when the forward fails after the block", async () => {
    answers = [creditBlock];
    forwardFails = true;
    const { dialog } = await forwardWith(JUSTIFICATION);

    expect(
      await within(dialog).findByText(
        "Não foi possível encaminhar o pedido. Tente novamente.",
      ),
    ).toBeInTheDocument();
    expect(submitBodies).toEqual([{}]);
    expect(forwardBodies).toEqual([{ justification: JUSTIFICATION }]);
  });

  it("asks for the justification and neither sends nor forwards when it is blank", async () => {
    const { dialog } = await forwardWith("");

    expect(
      await within(dialog).findByText("Escreva a justificativa."),
    ).toBeInTheDocument();
    expect(refreshCalls).toBe(0);
    expect(submitBodies).toEqual([]);
    expect(forwardBodies).toEqual([]);
  });

  it("offers no forward while the total is within the limit", async () => {
    available = 250_000;
    setSessionToken("token-seller");
    const client = createBrowserApiClient({ baseUrl: API });
    const queryClient = createQueryClient();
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

    expect(
      await screen.findByRole("button", { name: "Enviar ao ERP" }),
    ).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Encaminhar ao financeiro" }),
    ).not.toBeInTheDocument();
  });
});
