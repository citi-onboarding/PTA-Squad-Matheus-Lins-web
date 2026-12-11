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
import type { JsonBodyType } from "msw";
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

// F08 / US-008 (RN-03, RN-12, RN-13), task #35. The API answers follow the
// backend change f08-finance-approval (#34): POST /orders/:id/forward-to-finance,
// GET /finance/queue, POST /orders/:id/finance-approval, and
// POST /orders/:id/finance-refusal.

const API = "http://localhost:3001";

/** `reais` uses a no-break space, which Testing Library collapses on screen. */
const money = (cents: number) => reais(cents).replace(/\s/g, " ");

const users = {
  seller: { id: 1, name: "Patrícia Lins", email: "p@x.test", role: "SELLER" },
  manager: { id: 3, name: "Marina Costa", email: "m@x.test", role: "MANAGER" },
  finance: { id: 4, name: "Sérgio Alves", email: "s@x.test", role: "FINANCE" },
  admin: { id: 5, name: "Lucas Moura", email: "l@x.test", role: "ADMIN" },
} as const;
type Actor = keyof typeof users;

const patricia = { id: 1, name: "Patrícia Lins" };
const sergio = { id: 4, name: "Sérgio Alves" };

const JUSTIFICATION = "Cliente antigo, sempre pagou em dia.";
const REFUSAL = "Cliente com títulos vencidos há 60 dias.";
const REVIEW = "3f0c2b4e-8a1d-4c3e-9b7a-2d5e6f708192";

type Order = {
  id: number;
  customerCode: string;
  customerName: string;
  createdAt: string;
  totalCents: number;
  status: string;
  erpOrderNumber: number | null;
  source: "PORTAL" | "PDF";
  createdBy: { id: number; name: string };
  canEdit: boolean;
  forwardJustification: string | null;
  refusalReason: string | null;
};

const order = (
  id: number,
  status: string,
  extra: Partial<Order> = {},
): Order => ({
  id,
  customerCode: "C0016",
  customerName: "Instaladora Garanhuns Ltda",
  createdAt: "2026-12-02T13:00:00.000Z",
  totalCents: 2_500_000,
  status,
  erpOrderNumber: null,
  source: "PORTAL",
  createdBy: patricia,
  canEdit: false,
  forwardJustification: null,
  refusalReason: null,
  ...extra,
});

/** The orders as the test starts; each test works on a copy. */
const initialOrders = (): Order[] => [
  order(15, "SENT_TO_ERP", {
    erpOrderNumber: 98_301,
    forwardJustification: JUSTIFICATION,
  }),
  order(14, "APPROVED", { forwardJustification: JUSTIFICATION }),
  order(13, "REJECTED", {
    forwardJustification: JUSTIFICATION,
    refusalReason: REFUSAL,
  }),
  order(12, "AWAITING_FINANCE", { forwardJustification: JUSTIFICATION }),
  // Blocked but not editable by this user (another seller's order).
  order(10, "CREDIT_BLOCKED", { canEdit: false }),
  order(8, "CREDIT_BLOCKED", { canEdit: true }),
  order(7, "SENT_TO_ERP", { erpOrderNumber: 98_123 }),
  order(5, "DRAFT", { canEdit: true }),
];

const items = [
  {
    productCode: "P0101",
    description: "Cabo flexível 2,5 mm",
    unit: "RL",
    quantity: 3,
    unitPriceCents: 18_990,
    subtotalCents: 56_970,
  },
];

const detailOf = (o: Order) => ({
  id: o.id,
  customerCode: o.customerCode,
  customerName: o.customerName,
  status: o.status,
  items,
  totalCents: o.totalCents,
  availableLimitCents: 250_000,
  excessCents: 2_250_000,
  updatedAt: o.createdAt,
  erpOrderNumber: o.erpOrderNumber,
  source: o.source,
  createdAt: o.createdAt,
  createdBy: o.createdBy,
  canEdit: o.canEdit,
  forwardJustification: o.forwardJustification,
  refusalReason: o.refusalReason,
});

type HistoryEntry = {
  from: string | null;
  to: string;
  at: string;
  user: { id: number; name: string } | null;
  note: string | null;
};

const baseHistory = (o: Order): HistoryEntry[] => [
  { from: null, to: "DRAFT", at: o.createdAt, user: o.createdBy, note: null },
  {
    from: "DRAFT",
    to: "CREDIT_BLOCKED",
    at: "2026-12-02T13:05:00.000Z",
    user: null,
    note: "Limite insuficiente.",
  },
];

/** The approved order 15: forwarded, approved by finance, and sent. */
const approvedHistory: HistoryEntry[] = [
  {
    from: "CREDIT_BLOCKED",
    to: "AWAITING_FINANCE",
    at: "2026-12-08T13:00:00.000Z",
    user: patricia,
    note: JUSTIFICATION,
  },
  {
    from: "AWAITING_FINANCE",
    to: "APPROVED",
    at: "2026-12-09T13:00:00.000Z",
    user: sergio,
    note: null,
  },
  {
    from: "APPROVED",
    to: "SUBMITTING",
    at: "2026-12-09T13:00:00.000Z",
    user: sergio,
    note: null,
  },
  {
    from: "SUBMITTING",
    to: "SENT_TO_ERP",
    at: "2026-12-09T13:00:01.000Z",
    user: sergio,
    note: null,
  },
];

const refusedHistory: HistoryEntry[] = [
  {
    from: "CREDIT_BLOCKED",
    to: "AWAITING_FINANCE",
    at: "2026-12-08T13:00:00.000Z",
    user: patricia,
    note: JUSTIFICATION,
  },
  {
    from: "AWAITING_FINANCE",
    to: "REJECTED",
    at: "2026-12-09T13:00:00.000Z",
    user: sergio,
    note: REFUSAL,
  },
];

type QueueItem = {
  id: number;
  customerCode: string;
  customerName: string;
  sellerName: string;
  totalCents: number;
  availableLimitCents: number;
  excessCents: number;
  justification: string;
  forwardedAt: string;
};

/** Oldest forward first, as the API returns the queue. */
const initialQueue = (): QueueItem[] => [
  {
    id: 21,
    customerCode: "C0016",
    customerName: "Instaladora Garanhuns Ltda",
    sellerName: "Patrícia Lins",
    totalCents: 1_000_000,
    availableLimitCents: 250_000,
    excessCents: 750_000,
    justification: JUSTIFICATION,
    forwardedAt: "2026-12-08T13:00:00.000Z",
  },
  {
    id: 22,
    customerCode: "C0025",
    customerName: "Eletro Recife Ltda",
    sellerName: "Marina Costa",
    totalCents: 300_000,
    availableLimitCents: -50_000,
    excessCents: 350_000,
    justification: "Obra grande, pagamento antecipado combinado.",
    forwardedAt: "2026-12-09T13:00:00.000Z",
  },
];

type Answer = { status: number; body: JsonBodyType };

let orders: Order[];
let histories: Map<number, HistoryEntry[]>;
let queue: QueueItem[];
let listCalls: URLSearchParams[];
let detailCalls: Map<number, number>;
let queueCalls: number;
let failNextQueue: boolean;
let holdQueue: Promise<void> | null;
let failDetail: Set<number>;
let forwardBodies: unknown[];
let forwardAnswer: Answer | null;
let approvalCalls: { id: number; body: unknown }[];
/** Answers given in turn to the next approvals; success when empty. */
let approvalAnswers: Answer[];
let holdApproval: Promise<void> | null;
let refusalBodies: { id: number; body: unknown }[];
let refusalAnswer: Answer | null;

const problem = (status: number, extra: Record<string, unknown> = {}) => ({
  status,
  body: { status, detail: "Request failed", ...extra },
});

const deferred = () => {
  let release = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
};

// Below the 5 s test timeout, so a missing element fails its query, not the test clock.
beforeAll(() => configure({ asyncUtilTimeout: 3_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

beforeEach(() => {
  orders = initialOrders();
  histories = new Map([
    [15, approvedHistory],
    [13, refusedHistory],
  ]);
  queue = initialQueue();
  listCalls = [];
  detailCalls = new Map();
  queueCalls = 0;
  failNextQueue = false;
  holdQueue = null;
  failDetail = new Set();
  forwardBodies = [];
  forwardAnswer = null;
  approvalCalls = [];
  approvalAnswers = [];
  holdApproval = null;
  refusalBodies = [];
  refusalAnswer = null;

  const find = (id: number) => orders.find((o) => o.id === id);
  const historyOf = (o: Order) => [
    ...baseHistory(o),
    ...(histories.get(o.id) ?? []),
  ];

  server.use(
    http.get(`${API}/auth/me`, ({ request }) => {
      const actor = request.headers
        .get("Authorization")
        ?.replace("Bearer token-", "") as Actor | undefined;
      return actor && actor in users
        ? HttpResponse.json(users[actor])
        : HttpResponse.json({ status: 401 }, { status: 401 });
    }),
    http.get(`${API}/orders`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      listCalls.push(params);
      const status = params.get("status");
      const customerCode = params.get("customerCode");
      return HttpResponse.json({
        items: orders
          .filter(
            (o) =>
              (!status || o.status === status) &&
              (!customerCode || o.customerCode === customerCode),
          )
          .map((o) => ({
            id: o.id,
            customerCode: o.customerCode,
            customerName: o.customerName,
            createdAt: o.createdAt,
            totalCents: o.totalCents,
            status: o.status,
            erpOrderNumber: o.erpOrderNumber,
            source: o.source,
            createdBy: o.createdBy,
          })),
      });
    }),
    http.get(`${API}/orders/:id/history`, ({ params }) => {
      const o = find(Number(params.id));
      return o
        ? HttpResponse.json({ items: historyOf(o) })
        : HttpResponse.json({ status: 404 }, { status: 404 });
    }),
    http.get(`${API}/orders/:id`, ({ params }) => {
      const id = Number(params.id);
      detailCalls.set(id, (detailCalls.get(id) ?? 0) + 1);
      if (failDetail.has(id))
        return HttpResponse.json({ status: 500 }, { status: 500 });
      // Finance reads the queued orders' detail for the price dialog.
      const queued = queue.find((q) => q.id === id);
      if (queued)
        return HttpResponse.json(
          detailOf(order(id, "AWAITING_FINANCE", { totalCents: 1_000_000 })),
        );
      const o = find(id);
      return o
        ? HttpResponse.json(detailOf(o))
        : HttpResponse.json({ status: 404 }, { status: 404 });
    }),
    http.post(
      `${API}/orders/:id/forward-to-finance`,
      async ({ params, request }) => {
        const body = (await request.json()) as { justification: string };
        forwardBodies.push(body);
        if (forwardAnswer)
          return HttpResponse.json(forwardAnswer.body, {
            status: forwardAnswer.status,
          });
        const o = find(Number(params.id));
        if (!o) return HttpResponse.json({ status: 404 }, { status: 404 });
        histories.set(o.id, [
          ...(histories.get(o.id) ?? []),
          {
            from: o.status,
            to: "AWAITING_FINANCE",
            at: "2026-12-11T13:00:00.000Z",
            user: patricia,
            note: body.justification,
          },
        ]);
        o.status = "AWAITING_FINANCE";
        o.canEdit = false;
        o.forwardJustification = body.justification;
        return HttpResponse.json(detailOf(o));
      },
    ),
    http.get(`${API}/finance/queue`, async () => {
      queueCalls += 1;
      if (holdQueue) await holdQueue;
      if (failNextQueue) {
        failNextQueue = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      return HttpResponse.json({ items: queue });
    }),
    http.post(
      `${API}/orders/:id/finance-approval`,
      async ({ params, request }) => {
        const id = Number(params.id);
        const text = await request.text();
        approvalCalls.push({ id, body: text ? JSON.parse(text) : undefined });
        if (holdApproval) await holdApproval;
        const answer = approvalAnswers.shift();
        if (answer)
          return HttpResponse.json(answer.body, { status: answer.status });
        queue = queue.filter((q) => q.id !== id);
        return HttpResponse.json({
          id,
          status: "SENT_TO_ERP",
          erpOrderNumber: 98_300,
        });
      },
    ),
    http.post(
      `${API}/orders/:id/finance-refusal`,
      async ({ params, request }) => {
        const id = Number(params.id);
        refusalBodies.push({ id, body: await request.json() });
        if (refusalAnswer)
          return HttpResponse.json(refusalAnswer.body, {
            status: refusalAnswer.status,
          });
        queue = queue.filter((q) => q.id !== id);
        return HttpResponse.json(
          detailOf(order(id, "REJECTED", { refusalReason: REFUSAL })),
        );
      },
    ),
    http.get(`${API}/customers/:code`, ({ params }) =>
      params.code === "C0016"
        ? HttpResponse.json({
            code: "C0016",
            legalName: "Instaladora Garanhuns Ltda",
            cnpj: "46042350000111",
            city: "Garanhuns",
            state: "PE",
            sellerCode: "Patrícia Lins",
            status: "ACTIVE",
            availableLimitCents: 250_000,
            segment: "Instaladora",
            registeredAt: "2021-12-20T03:00:00.000Z",
            creditLimitCents: 1_000_000,
            openAmountCents: 500_000,
            overdueAmountCents: 0,
            lastUpdatedAt: "2026-11-30T17:00:00.000Z",
            overdueReceivables: [],
            churnRisk: null,
          })
        : HttpResponse.json({ status: 404 }, { status: 404 }),
    ),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
});

function renderPortal(path: string, actor: Actor = "seller") {
  setSessionToken(`token-${actor}`);
  const client = createBrowserApiClient({ baseUrl: API });
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={client}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
  return { router, user: userEvent.setup() };
}

/** Text that may appear next to the order (table and cards) or once on the page. */
async function expectShown(text: string | RegExp) {
  expect((await screen.findAllByText(text)).length).toBeGreaterThan(0);
}

/** The first of the buttons with this name (the table and the cards both hold one). */
async function button(name: string) {
  const [first] = await screen.findAllByRole("button", { name });
  if (!first) throw new Error(`No button ${name}`);
  return first;
}

/** The queue as cards, the layout jsdom renders below the desktop breakpoint. */
async function queueCards() {
  return screen.findByRole("list", { name: "Fila do financeiro" });
}

function cardOf(list: HTMLElement, id: number) {
  const card = within(list)
    .getAllByRole("listitem")
    .find((li) => within(li).queryByText(`#${String(id)}`));
  if (!card) throw new Error(`No card for order #${String(id)}`);
  return card;
}

const inQueue = (id: number) =>
  screen.queryAllByRole("button", { name: `Aprovar pedido #${String(id)}` })
    .length > 0;

async function openForward(
  path = "/pedidos/8/detalhes",
  actor: Actor = "seller",
) {
  const { user, router } = renderPortal(path, actor);
  await user.click(
    await screen.findByRole("button", { name: "Encaminhar ao financeiro" }),
  );
  const dialog = await screen.findByRole("dialog");
  return { user, router, dialog };
}

async function openRefusal(id = 21) {
  const { user } = renderPortal("/financeiro/fila", "finance");
  await user.click(await button(`Recusar pedido #${String(id)}`));
  const dialog = await screen.findByRole("dialog");
  return { user, dialog };
}

describe("F08 / US-008 forwarding a credit-blocked order to finance", () => {
  it("asks for the justification and sends nothing when it is blank", async () => {
    const { user, dialog } = await openForward();

    await user.type(within(dialog).getByLabelText("Justificativa"), "   ");
    await user.click(
      within(dialog).getByRole("button", { name: "Encaminhar" }),
    );

    expect(
      await within(dialog).findByText("Escreva a justificativa."),
    ).toBeInTheDocument();
    expect(forwardBodies).toEqual([]);
  });

  it("refuses a justification over 500 characters without a request", async () => {
    const { user, dialog } = await openForward();

    await user.click(within(dialog).getByLabelText("Justificativa"));
    await user.paste("x".repeat(501));
    await user.click(
      within(dialog).getByRole("button", { name: "Encaminhar" }),
    );

    expect(
      await within(dialog).findByText(
        "A justificativa pode ter até 500 caracteres.",
      ),
    ).toBeInTheDocument();
    expect(forwardBodies).toEqual([]);
  });

  it("forwards with the trimmed justification and shows Aguardando financeiro with it in the history", async () => {
    const { user, dialog } = await openForward();

    await user.type(
      within(dialog).getByLabelText("Justificativa"),
      `  ${JUSTIFICATION}  `,
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Encaminhar" }),
    );

    await waitFor(() => {
      expect(forwardBodies).toEqual([{ justification: JUSTIFICATION }]);
    });
    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    expect(
      await within(summary).findByText("Aguardando financeiro"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Justificativa do encaminhamento"),
    ).toBeInTheDocument();
    const history = await screen.findByRole("list", {
      name: "Histórico do pedido",
    });
    expect(
      await within(history).findByText(
        "Bloqueado por crédito → Aguardando financeiro",
      ),
    ).toBeInTheDocument();
    expect(within(history).getByText(JUSTIFICATION)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Encaminhar ao financeiro" }),
    ).not.toBeInTheDocument();
  });

  it("lets the manager forward a seller's credit-blocked order", async () => {
    const { user, dialog } = await openForward(
      "/pedidos/8/detalhes",
      "manager",
    );

    await user.type(
      within(dialog).getByLabelText("Justificativa"),
      JUSTIFICATION,
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Encaminhar" }),
    );

    await waitFor(() => {
      expect(forwardBodies).toEqual([{ justification: JUSTIFICATION }]);
    });
    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    expect(
      await within(summary).findByText("Aguardando financeiro"),
    ).toBeInTheDocument();
  });

  it.each([
    [5, "a draft"],
    [12, "an order awaiting finance"],
    [7, "an order sent to the ERP"],
    [13, "a refused order"],
    [10, "a blocked order the user may not edit"],
  ])("offers no forward for order %i (%s)", async (id) => {
    renderPortal(`/pedidos/${String(id)}/detalhes`);

    await screen.findByRole("region", { name: "Resumo do pedido" });
    expect(
      screen.queryByRole("button", { name: "Encaminhar ao financeiro" }),
    ).not.toBeInTheDocument();
  });

  it("says the order is no longer blocked on 409 and reads the detail again", async () => {
    forwardAnswer = problem(409);
    const { user, dialog } = await openForward();
    const readsBefore = detailCalls.get(8) ?? 0;

    await user.type(
      within(dialog).getByLabelText("Justificativa"),
      JUSTIFICATION,
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Encaminhar" }),
    );

    expect(
      await within(dialog).findByText(
        "Este pedido não está mais bloqueado por crédito.",
      ),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(detailCalls.get(8) ?? 0).toBeGreaterThan(readsBefore);
    });
  });

  it.each([
    [400, "Confira a justificativa e tente novamente."],
    [403, "Você não tem permissão para encaminhar este pedido."],
    [404, "Pedido não encontrado."],
    [500, "Não foi possível encaminhar o pedido. Tente novamente."],
  ])("shows the Portuguese message for a %i answer", async (status, text) => {
    forwardAnswer = problem(status);
    const { user, dialog } = await openForward();

    await user.type(
      within(dialog).getByLabelText("Justificativa"),
      JUSTIFICATION,
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Encaminhar" }),
    );

    expect(await within(dialog).findByText(text)).toBeInTheDocument();
    expect(
      within(dialog).queryByText("Request failed"),
    ).not.toBeInTheDocument();
  });
});

describe("F08 / US-008 the finance queue", () => {
  it.each([
    ["finance", true],
    ["seller", false],
    ["manager", false],
    ["admin", false],
  ] as const)(
    "offers Fila do financeiro in the menu to %s: %s",
    async (actor, shown) => {
      renderPortal(actor === "admin" ? "/admin" : "/clientes", actor);

      const menu = await screen.findByRole("navigation", {
        name: "Menu principal",
      });
      if (shown)
        expect(
          within(menu).getByRole("link", { name: "Fila do financeiro" }),
        ).toHaveAttribute("href", "/financeiro/fila");
      else
        expect(
          within(menu).queryByRole("link", { name: "Fila do financeiro" }),
        ).not.toBeInTheDocument();
    },
  );

  it.each(["seller", "manager", "admin"] as const)(
    "denies the page to %s without reading the queue",
    async (actor) => {
      renderPortal("/financeiro/fila", actor);

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
      expect(queueCalls).toBe(0);
    },
  );

  it("lists every order with customer, seller, total, available limit, excess, and justification in API order", async () => {
    renderPortal("/financeiro/fila", "finance");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Fila do financeiro",
      }),
    ).toBeInTheDocument();
    const cards = await queueCards();
    const shown = within(cards)
      .getAllByRole("listitem")
      .map((li) => /#(\d+)/.exec(li.textContent ?? "")?.[1]);
    expect(shown).toEqual(["21", "22"]);
    const first = cardOf(cards, 21);
    for (const text of [
      "Instaladora Garanhuns Ltda",
      "C0016",
      "Patrícia Lins",
      money(1_000_000),
      money(250_000),
      money(750_000),
      JUSTIFICATION,
    ])
      expect(first).toHaveTextContent(text);
  });

  it("keeps the same fields in the desktop table", async () => {
    renderPortal("/financeiro/fila", "finance");

    const table = await screen.findByRole("table", {
      name: "Fila do financeiro",
    });
    const row = within(table)
      .getAllByRole("row")
      .find((tr) => within(tr).queryByText("#22"));
    expect(row).toBeDefined();
    for (const text of [
      "Eletro Recife Ltda",
      "Marina Costa",
      money(300_000),
      money(350_000),
      "Obra grande, pagamento antecipado combinado.",
    ])
      expect(row).toHaveTextContent(text);
  });

  it("shows a negative available limit in reais", async () => {
    renderPortal("/financeiro/fila", "finance");

    const cards = await queueCards();
    expect(cardOf(cards, 22)).toHaveTextContent(money(-50_000));
  });

  it("shows a loading state while the queue is read", async () => {
    const { promise, release } = deferred();
    holdQueue = promise;
    renderPortal("/financeiro/fila", "finance");

    expect(await screen.findByText(/Carregando/)).toBeInTheDocument();
    release();
    expect(await queueCards()).toBeInTheDocument();
  });

  it("says when no order awaits finance", async () => {
    queue = [];
    renderPortal("/financeiro/fila", "finance");

    expect(
      await screen.findByText("Nenhum pedido aguardando"),
    ).toBeInTheDocument();
  });

  it("offers a retry when the queue fails to load", async () => {
    failNextQueue = true;
    const { user } = renderPortal("/financeiro/fila", "finance");

    expect(
      await screen.findByText("Não foi possível carregar a fila."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await queueCards()).toBeInTheDocument();
  });
});

describe("F08 / US-008 finance approves an order", () => {
  it("shows the ERP number and the order leaves the queue", async () => {
    const { user } = renderPortal("/financeiro/fila", "finance");

    await user.click(await button("Aprovar pedido #21"));

    await expectShown(
      "Pedido #21 aprovado e enviado ao ERP com o número 98300.",
    );
    await waitFor(() => {
      expect(inQueue(21)).toBe(false);
    });
    expect(inQueue(22)).toBe(true);
    expect(approvalCalls.map((call) => call.id)).toEqual([21]);
  });

  it("disables every order's actions while one approval runs", async () => {
    const { promise, release } = deferred();
    holdApproval = promise;
    const { user } = renderPortal("/financeiro/fila", "finance");

    await user.click(await button("Aprovar pedido #21"));

    await waitFor(() => {
      for (const action of screen.getAllByRole("button", {
        name: "Aprovar pedido #21",
      }))
        expect(action).toBeDisabled();
    });
    for (const name of [
      "Recusar pedido #21",
      "Aprovar pedido #22",
      "Recusar pedido #22",
    ])
      for (const action of screen.getAllByRole("button", { name }))
        expect(action).toBeDisabled();
    release();

    // Until the outcome is shown: then the other order can be decided again.
    await expectShown(
      "Pedido #21 aprovado e enviado ao ERP com o número 98300.",
    );
    await waitFor(() => {
      for (const name of ["Aprovar pedido #22", "Recusar pedido #22"])
        for (const action of screen.getAllByRole("button", { name }))
          expect(action).toBeEnabled();
    });
  });

  it("opens the price dialog with descriptions and approves again with the price review", async () => {
    approvalAnswers = [
      problem(409, {
        code: "PRICE_CHANGED",
        priceReviewId: REVIEW,
        changes: [
          {
            productCode: "P0101",
            oldUnitPriceCents: 18_990,
            newUnitPriceCents: 19_990,
          },
        ],
        totalCents: 1_003_000,
      }),
    ];
    const { user } = renderPortal("/financeiro/fila", "finance");

    await user.click(await button("Aprovar pedido #21"));

    const dialog = await screen.findByRole("dialog", {
      name: "Preços atualizados no ERP",
    });
    expect(
      await within(dialog).findByText("Cabo flexível 2,5 mm · P0101"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(`De ${money(18_990)} para ${money(19_990)}`),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(`Novo total: ${money(1_003_000)}`),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Confirmar" }));

    await expectShown(
      "Pedido #21 aprovado e enviado ao ERP com o número 98300.",
    );
    // The approval body follows the F07 submission body (strict on the API).
    expect(approvalCalls.map((call) => call.body)).toEqual([
      {},
      { confirmPrices: true, priceReviewId: REVIEW },
    ]);
  });

  it("shows the product code in the price dialog when the description cannot be read", async () => {
    failDetail.add(21);
    approvalAnswers = [
      problem(409, {
        code: "PRICE_CHANGED",
        priceReviewId: REVIEW,
        changes: [
          {
            productCode: "P0101",
            oldUnitPriceCents: 18_990,
            newUnitPriceCents: 19_990,
          },
        ],
        totalCents: 1_003_000,
      }),
    ];
    const { user } = renderPortal("/financeiro/fila", "finance");

    await user.click(await button("Aprovar pedido #21"));

    const dialog = await screen.findByRole("dialog", {
      name: "Preços atualizados no ERP",
    });
    expect(await within(dialog).findByText(/P0101/)).toBeInTheDocument();
    expect(within(dialog).queryByText(/Cabo flexível/)).not.toBeInTheDocument();
  });

  it("keeps the order in the queue without a request when the price dialog is closed", async () => {
    approvalAnswers = [
      problem(409, {
        code: "PRICE_CHANGED",
        priceReviewId: REVIEW,
        changes: [
          {
            productCode: "P0101",
            oldUnitPriceCents: 18_990,
            newUnitPriceCents: 19_990,
          },
        ],
        totalCents: 1_003_000,
      }),
    ];
    const { user } = renderPortal("/financeiro/fila", "finance");

    await user.click(await button("Aprovar pedido #21"));
    await screen.findByRole("dialog", { name: "Preços atualizados no ERP" });
    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(approvalCalls).toHaveLength(1);
    expect(inQueue(21)).toBe(true);
  });

  it("says the approval stood but the send was not confirmed on 502, and reads the queue again", async () => {
    approvalAnswers = [problem(502)];
    const { user } = renderPortal("/financeiro/fila", "finance");
    await queueCards();
    const readsBefore = queueCalls;

    await user.click(await button("Aprovar pedido #21"));

    await expectShown(
      "Pedido #21 aprovado, mas o envio ao ERP não foi confirmado. O vendedor pode tentar de novo pelo pedido.",
    );
    await waitFor(() => {
      expect(queueCalls).toBeGreaterThan(readsBefore);
    });
  });

  it.each([
    [{ reason: "CUSTOMER_NOT_ACTIVE" }, "O cliente não está ativo no ERP."],
    [
      { code: "INVALID_PRODUCT" },
      "Um produto do pedido não está ativo no ERP.",
    ],
    [
      { reason: "ERP_UNAVAILABLE" },
      "O ERP não respondeu. Tente aprovar de novo mais tarde.",
    ],
  ])("keeps the order in the queue on a 422 stop (%o)", async (extra, text) => {
    approvalAnswers = [problem(422, extra)];
    const { user } = renderPortal("/financeiro/fila", "finance");

    await user.click(await button("Aprovar pedido #21"));

    await expectShown(text);
    expect(inQueue(21)).toBe(true);
  });

  it("shows the ERP refusal with the API reason", async () => {
    approvalAnswers = [
      problem(422, {
        code: "ERP_REFUSED",
        detail: "Cliente sem cadastro fiscal.",
      }),
    ];
    const { user } = renderPortal("/financeiro/fila", "finance");

    await user.click(await button("Aprovar pedido #21"));

    await expectShown(
      /O ERP recusou o pedido\..*Cliente sem cadastro fiscal\./,
    );
  });

  it("says the order was already decided on 409 and reads the queue again", async () => {
    approvalAnswers = [problem(409, { code: "NOT_AWAITING_FINANCE" })];
    const { user } = renderPortal("/financeiro/fila", "finance");
    await queueCards();
    const readsBefore = queueCalls;

    await user.click(await button("Aprovar pedido #21"));

    await expectShown("Este pedido já foi decidido.");
    await waitFor(() => {
      expect(queueCalls).toBeGreaterThan(readsBefore);
    });
  });

  it.each([
    [400, "Não foi possível aprovar o pedido. Tente novamente."],
    [403, "Você não tem permissão para aprovar pedidos."],
    [404, "Pedido não encontrado."],
    [500, "Não foi possível aprovar o pedido. Tente novamente."],
  ])(
    "shows the Portuguese message for a %i approval answer",
    async (status, text) => {
      approvalAnswers = [problem(status)];
      const { user } = renderPortal("/financeiro/fila", "finance");

      await user.click(await button("Aprovar pedido #21"));

      await expectShown(text);
      expect(screen.queryByText("Request failed")).not.toBeInTheDocument();
    },
  );

  it("lets the seller see Enviado ao ERP and the approval by finance in the history", async () => {
    renderPortal("/pedidos/15/detalhes");

    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    expect(
      await within(summary).findByText("Enviado ao ERP"),
    ).toBeInTheDocument();
    const history = await screen.findByRole("list", {
      name: "Histórico do pedido",
    });
    const approval = (
      await within(history).findByText("Aguardando financeiro → Aprovado")
    ).closest("li");
    expect(approval).toHaveTextContent("Sérgio Alves");
  });
});

describe("F08 / US-008 finance refuses an order", () => {
  it("asks for the reason and sends nothing when it is blank", async () => {
    const { user, dialog } = await openRefusal();

    await user.type(within(dialog).getByLabelText("Motivo da recusa"), "  ");
    await user.click(
      within(dialog).getByRole("button", { name: "Confirmar recusa" }),
    );

    expect(
      await within(dialog).findByText("Escreva o motivo da recusa."),
    ).toBeInTheDocument();
    expect(refusalBodies).toEqual([]);
  });

  it("refuses a reason over 500 characters without a request", async () => {
    const { user, dialog } = await openRefusal();

    await user.click(within(dialog).getByLabelText("Motivo da recusa"));
    await user.paste("x".repeat(501));
    await user.click(
      within(dialog).getByRole("button", { name: "Confirmar recusa" }),
    );

    expect(
      await within(dialog).findByText("O motivo pode ter até 500 caracteres."),
    ).toBeInTheDocument();
    expect(refusalBodies).toEqual([]);
  });

  it("refuses with the trimmed reason and the order leaves the queue", async () => {
    const { user, dialog } = await openRefusal();

    await user.type(
      within(dialog).getByLabelText("Motivo da recusa"),
      `  ${REFUSAL}  `,
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Confirmar recusa" }),
    );

    await expectShown("Pedido #21 recusado.");
    expect(refusalBodies).toEqual([{ id: 21, body: { reason: REFUSAL } }]);
    await waitFor(() => {
      expect(inQueue(21)).toBe(false);
    });
  });

  it("says the order was already decided on 409 and reads the queue again", async () => {
    refusalAnswer = problem(409);
    const { user, dialog } = await openRefusal();
    const readsBefore = queueCalls;

    await user.type(within(dialog).getByLabelText("Motivo da recusa"), REFUSAL);
    await user.click(
      within(dialog).getByRole("button", { name: "Confirmar recusa" }),
    );

    expect(
      await within(dialog).findByText("Este pedido já foi decidido."),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(queueCalls).toBeGreaterThan(readsBefore);
    });
  });

  it.each([
    [400, "Confira o motivo e tente novamente."],
    [403, "Você não tem permissão para recusar pedidos."],
    [404, "Pedido não encontrado."],
    [500, "Não foi possível recusar o pedido. Tente novamente."],
  ])(
    "shows the Portuguese message for a %i refusal answer",
    async (status, text) => {
      refusalAnswer = problem(status);
      const { user, dialog } = await openRefusal();

      await user.type(
        within(dialog).getByLabelText("Motivo da recusa"),
        REFUSAL,
      );
      await user.click(
        within(dialog).getByRole("button", { name: "Confirmar recusa" }),
      );

      expect(await within(dialog).findByText(text)).toBeInTheDocument();
      expect(
        within(dialog).queryByText("Request failed"),
      ).not.toBeInTheDocument();
    },
  );

  it("lets the seller see Recusado with the reason in the detail and the history", async () => {
    renderPortal("/pedidos/13/detalhes");

    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    expect(await within(summary).findByText("Recusado")).toBeInTheDocument();
    expect(screen.getByText("Motivo da recusa")).toBeInTheDocument();
    const history = await screen.findByRole("list", {
      name: "Histórico do pedido",
    });
    const refusal = (
      await within(history).findByText("Aguardando financeiro → Recusado")
    ).closest("li");
    expect(refusal).toHaveTextContent(REFUSAL);
    expect(refusal).toHaveTextContent("Sérgio Alves");
  });
});

describe("F08 / US-008 finance statuses on the orders", () => {
  it("shows the justification and no refusal reason on an order awaiting finance", async () => {
    renderPortal("/pedidos/12/detalhes");

    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    expect(
      await within(summary).findByText("Aguardando financeiro"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Justificativa do encaminhamento"),
    ).toBeInTheDocument();
    expect(screen.getByText(JUSTIFICATION)).toBeInTheDocument();
    expect(screen.queryByText("Motivo da recusa")).not.toBeInTheDocument();
  });

  it("shows the finance labels in Meus pedidos", async () => {
    renderPortal("/pedidos");

    const table = await screen.findByRole("table", { name: "Meus pedidos" });
    for (const [id, label] of [
      [12, "Aguardando financeiro"],
      [14, "Aprovado"],
      [13, "Recusado"],
    ] as const) {
      const row = within(table)
        .getAllByRole("row")
        .find((tr) => within(tr).queryByText(`#${String(id)}`));
      expect(row).toHaveTextContent(label);
    }
  });

  it.each([
    ["Aguardando financeiro", "AWAITING_FINANCE", 12],
    ["Aprovado", "APPROVED", 14],
    ["Recusado", "REJECTED", 13],
  ] as const)("filters Meus pedidos by %s", async (label, status, id) => {
    const { router, user } = renderPortal("/pedidos");
    await screen.findByRole("table", { name: "Meus pedidos" });

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status" }),
      label,
    );

    await waitFor(() => {
      expect(listCalls.at(-1)?.get("status")).toBe(status);
    });
    expect(router.state.location.search).toBe(`?status=${status}`);
    const table = await screen.findByRole("table", { name: "Meus pedidos" });
    await waitFor(() => {
      expect(within(table).getAllByRole("row")).toHaveLength(2);
    });
    expect(table).toHaveTextContent(`#${String(id)}`);
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent(label);
  });

  it("shows Recusado in the customer's portal orders", async () => {
    renderPortal("/clientes/C0016");

    const block = await screen.findByRole("region", {
      name: "Pedidos deste cliente no portal",
    });
    const table = await within(block).findByRole("table", {
      name: "Pedidos deste cliente no portal",
    });
    const row = within(table)
      .getAllByRole("row")
      .find((tr) => within(tr).queryByText("#13"));
    expect(row).toHaveTextContent("Recusado");
  });
});
