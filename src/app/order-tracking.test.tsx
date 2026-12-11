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

/** `reais` uses a no-break space, which Testing Library collapses on screen. */
const money = (cents: number) => reais(cents).replace(/\s/g, " ");

const users = {
  seller: { id: 1, name: "Patrícia Lins", email: "p@x.test", role: "SELLER" },
  manager: { id: 3, name: "Marina Costa", email: "m@x.test", role: "MANAGER" },
  finance: { id: 4, name: "Fábio Nunes", email: "f@x.test", role: "FINANCE" },
  admin: { id: 5, name: "Lucas Moura", email: "l@x.test", role: "ADMIN" },
} as const;
type Actor = keyof typeof users;

const patricia = { id: 1, name: "Patrícia Lins" };
const marina = { id: 3, name: "Marina Costa" };

type Summary = {
  id: number;
  customerCode: string;
  customerName: string;
  createdAt: string;
  totalCents: number;
  status: string;
  erpOrderNumber: number | null;
  source: "PORTAL" | "PDF";
  createdBy: { id: number; name: string };
};

/** Newest first, as the API returns them. Times in UTC; 13:00Z is 10:00 in Recife. */
const allOrders: Summary[] = [
  {
    id: 9,
    customerCode: "C0016",
    customerName: "Instaladora Garanhuns Ltda",
    createdAt: "2026-12-03T13:00:00.000Z",
    totalCents: 90_000,
    status: "SUBMIT_ERROR",
    erpOrderNumber: null,
    source: "PORTAL",
    createdBy: patricia,
  },
  {
    id: 8,
    customerCode: "C0016",
    customerName: "Instaladora Garanhuns Ltda",
    createdAt: "2026-12-02T13:00:00.000Z",
    totalCents: 2_500_000,
    status: "CREDIT_BLOCKED",
    erpOrderNumber: null,
    source: "PORTAL",
    createdBy: marina,
  },
  {
    id: 7,
    customerCode: "C0025",
    customerName: "Eletro Recife Ltda",
    createdAt: "2026-12-01T13:00:00.000Z",
    totalCents: 150_000,
    status: "SENT_TO_ERP",
    erpOrderNumber: 98_123,
    source: "PDF",
    createdBy: patricia,
  },
  {
    id: 6,
    customerCode: "C0025",
    customerName: "Eletro Recife Ltda",
    createdAt: "2026-11-30T13:00:00.000Z",
    totalCents: 12_000,
    status: "SUBMITTING",
    erpOrderNumber: null,
    source: "PORTAL",
    createdBy: patricia,
  },
  {
    id: 5,
    customerCode: "C0025",
    customerName: "Eletro Recife Ltda",
    createdAt: "2026-11-29T13:00:00.000Z",
    totalCents: 4_000,
    status: "DRAFT",
    erpOrderNumber: null,
    source: "PORTAL",
    createdBy: patricia,
  },
];

/** Whether the signed-in seller may edit each order (the API's `canEdit`). */
const canEdit: Record<number, boolean> = {
  9: true,
  8: false,
  7: true,
  6: true,
  5: true,
};

function detailOf(order: Summary) {
  return {
    id: order.id,
    customerCode: order.customerCode,
    customerName: order.customerName,
    status: order.status,
    items: [
      {
        productCode: "P0101",
        description: "Cabo flexível 2,5 mm",
        unit: "RL",
        quantity: 3,
        unitPriceCents: 18_990,
        subtotalCents: 56_970,
      },
      {
        productCode: "P0303",
        description: "Disjuntor bipolar 20 A",
        unit: "UN",
        quantity: 10,
        unitPriceCents: 4_590,
        subtotalCents: 45_900,
      },
    ],
    totalCents: order.totalCents,
    availableLimitCents: 250_000,
    excessCents: 0,
    updatedAt: order.createdAt,
    erpOrderNumber: order.erpOrderNumber,
    source: order.source,
    createdAt: order.createdAt,
    createdBy: order.createdBy,
    canEdit: canEdit[order.id] ?? false,
  };
}

const historyOf = (order: Summary) => [
  {
    from: null,
    to: "DRAFT",
    at: order.createdAt,
    user: order.createdBy,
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

const record = {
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
};

let listed: Summary[];
/** Query strings the order listing received. */
let listCalls: URLSearchParams[];
let failNextList: boolean;
let failNextHistory: boolean;
let historyCalls: number;
/** Orders sent to the ERP after the test started, as from the order screen. */
let sentElsewhere: Set<number>;

const current = (order: Summary): Summary =>
  sentElsewhere.has(order.id)
    ? { ...order, status: "SENT_TO_ERP", erpOrderNumber: 98_200 }
    : order;

// Below the 5 s test timeout, so a missing element fails its query, not the test clock.
beforeAll(() => configure({ asyncUtilTimeout: 3_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

beforeEach(() => {
  listed = allOrders;
  listCalls = [];
  failNextList = false;
  failNextHistory = false;
  historyCalls = 0;
  sentElsewhere = new Set();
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
      if (failNextList) {
        failNextList = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      const q = params.get("q")?.toLowerCase();
      const status = params.get("status");
      const customerCode = params.get("customerCode");
      return HttpResponse.json({
        items: listed
          .map(current)
          .filter(
            (order) =>
              (!q ||
                order.customerName.toLowerCase().includes(q) ||
                order.customerCode.toLowerCase().includes(q)) &&
              (!status || order.status === status) &&
              (!customerCode || order.customerCode === customerCode),
          ),
      });
    }),
    http.get(`${API}/orders/:id/history`, ({ params }) => {
      historyCalls += 1;
      if (failNextHistory) {
        failNextHistory = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      const order = allOrders.find((o) => o.id === Number(params.id));
      return order
        ? HttpResponse.json({ items: historyOf(order) })
        : HttpResponse.json({ status: 404 }, { status: 404 });
    }),
    http.get(`${API}/orders/:id`, ({ params }) => {
      const id = Number(params.id);
      if (id === 44) return HttpResponse.json({ status: 403 }, { status: 403 });
      if (id === 55) return HttpResponse.json({ status: 500 }, { status: 500 });
      const order = allOrders.find((o) => o.id === id);
      return order
        ? HttpResponse.json(detailOf(current(order)))
        : HttpResponse.json({ status: 404 }, { status: 404 });
    }),
    http.get(`${API}/customers/:code`, ({ params }) =>
      params.code === "C0016"
        ? HttpResponse.json(record)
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

/** The desktop table of Meus pedidos, once loaded. */
async function ordersTable() {
  return screen.findByRole("table", { name: "Meus pedidos" });
}

/** The table row of an order. */
function rowOf(table: HTMLElement, id: number) {
  const row = within(table)
    .getAllByRole("row")
    .find((tr) => within(tr).queryByText(`#${String(id)}`));
  if (!row) throw new Error(`No row for order #${String(id)}`);
  return row;
}

const shownIds = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    // The number is the first cell; the whole row text would run it into the date.
    .map((tr) =>
      Number(
        /#(\d+)/.exec(
          within(tr).getAllByRole("cell")[0]?.textContent ?? "",
        )?.[1],
      ),
    );

describe("F09 / US-009 Meus pedidos in the menu", () => {
  // Task #36: the manager and finance get "Pedidos da equipe" (US-010, §4.2).
  it.each([
    ["seller", "/clientes", "Meus pedidos"],
    ["manager", "/clientes", "Pedidos da equipe"],
    ["finance", "/clientes", "Pedidos da equipe"],
    ["admin", "/admin/usuarios", null],
  ] as const)(
    "offers the orders entry to %s: %s",
    async (actor, path, label) => {
      renderPortal(path, actor);

      const menu = await screen.findByRole("navigation", {
        name: "Menu principal",
      });
      if (label)
        expect(within(menu).getByRole("link", { name: label })).toHaveAttribute(
          "href",
          "/pedidos",
        );
      else
        for (const name of ["Meus pedidos", "Pedidos da equipe"])
          expect(
            within(menu).queryByRole("link", { name }),
          ).not.toBeInTheDocument();
    },
  );
});

describe("F09 / US-009 the order list", () => {
  it("lists the seller's and portfolio orders newest first with every field", async () => {
    renderPortal("/pedidos");

    const table = await ordersTable();
    expect(
      screen.getByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
    expect(shownIds(table)).toEqual([9, 8, 7, 6, 5]);

    const sent = rowOf(table, 7);
    expect(sent).toHaveTextContent("Eletro Recife Ltda");
    expect(sent).toHaveTextContent("C0025");
    expect(sent).toHaveTextContent("01/12/2026");
    expect(sent).toHaveTextContent(money(150_000));
    expect(sent).toHaveTextContent("Enviado ao ERP");
    expect(sent).toHaveTextContent("98123");
    expect(sent).toHaveTextContent("Patrícia Lins");

    const byManager = rowOf(table, 8);
    expect(byManager).toHaveTextContent("Marina Costa");
    expect(byManager).toHaveTextContent("Bloqueado por crédito");
  });

  it("shows a missing ERP number as a dash with an accessible name", async () => {
    renderPortal("/pedidos");

    const row = rowOf(await ordersTable(), 8);
    expect(within(row).getByLabelText("sem número do ERP")).toHaveTextContent(
      "—",
    );
  });

  it("shows every status with its portal label", async () => {
    renderPortal("/pedidos");

    const table = await ordersTable();
    for (const [id, label] of [
      [5, "Rascunho"],
      [8, "Bloqueado por crédito"],
      [6, "Enviando"],
      [7, "Enviado ao ERP"],
      [9, "Erro de envio"],
    ] as const)
      expect(rowOf(table, id)).toHaveTextContent(label);
  });

  it("keeps every order field in the labelled cards of narrow screens", async () => {
    renderPortal("/pedidos");

    const cards = await screen.findByRole("list", { name: "Meus pedidos" });
    const first = within(cards).getAllByRole("listitem")[0];
    expect(first).toBeDefined();
    if (!first) return;
    for (const text of [
      "#9",
      "Instaladora Garanhuns Ltda",
      "03/12/2026",
      money(90_000),
      "Erro de envio",
      "Patrícia Lins",
    ])
      expect(first).toHaveTextContent(text);
  });

  it("filters by part of the customer name and keeps it in the address", async () => {
    const { router, user } = renderPortal("/pedidos");
    await ordersTable();

    await user.type(
      screen.getByRole("searchbox", { name: "Buscar por cliente" }),
      "garan",
    );

    await waitFor(() => {
      expect(
        shownIds(screen.getByRole("table", { name: "Meus pedidos" })),
      ).toEqual([9, 8]);
    });
    expect(listCalls.at(-1)?.get("q")).toBe("garan");
    expect(router.state.location.search).toBe("?q=garan");
  });

  it("filters by status and keeps it in the address", async () => {
    const { router, user } = renderPortal("/pedidos");
    await ordersTable();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status" }),
      "Bloqueado por crédito",
    );

    await waitFor(() => {
      expect(
        shownIds(screen.getByRole("table", { name: "Meus pedidos" })),
      ).toEqual([8]);
    });
    expect(listCalls.at(-1)?.get("status")).toBe("CREDIT_BLOCKED");
    expect(router.state.location.search).toBe("?status=CREDIT_BLOCKED");
  });

  it("offers Todos and every tracked status in the status filter", async () => {
    renderPortal("/pedidos");
    await ordersTable();

    expect(
      within(screen.getByRole("combobox", { name: "Status" }))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "Todos",
      "Rascunho",
      "Bloqueado por crédito",
      "Aguardando financeiro",
      "Aprovado",
      "Recusado",
      "Enviando",
      "Enviado ao ERP",
      "Erro de envio",
      "Cancelado",
    ]);
  });

  it("applies the text filter at once when it is submitted", async () => {
    const { router, user } = renderPortal("/pedidos");
    await ordersTable();

    await user.type(
      screen.getByRole("searchbox", { name: "Buscar por cliente" }),
      "C0025{Enter}",
    );

    // Checked before the typing pause ends: only the submission can explain it.
    expect(router.state.location.search).toBe("?q=C0025");
    await waitFor(() => {
      expect(listCalls.at(-1)?.get("q")).toBe("C0025");
    });
  });

  it("reads both filters from the address", async () => {
    renderPortal("/pedidos?q=eletro&status=SUBMIT_ERROR");

    await screen.findByText("Nenhum pedido encontrado para esses filtros");
    expect(
      screen.getByRole("searchbox", { name: "Buscar por cliente" }),
    ).toHaveValue("eletro");
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveValue(
      "SUBMIT_ERROR",
    );
    expect(listCalls.at(-1)?.get("q")).toBe("eletro");
    expect(listCalls.at(-1)?.get("status")).toBe("SUBMIT_ERROR");
  });

  it("trims the text filter and sends at most 100 characters", async () => {
    const { user } = renderPortal("/pedidos");
    await ordersTable();
    const search = screen.getByRole("searchbox", {
      name: "Buscar por cliente",
    });

    await user.type(search, `  ${"a".repeat(120)}  `);

    expect(search).toHaveAttribute("maxlength", "100");
    await waitFor(() => {
      expect(listCalls.at(-1)?.get("q")).toBe("a".repeat(98));
    });
    // 124 keystrokes: above the default 5 s when the machine is busy.
  }, 15_000);

  it("says when the seller has no orders yet", async () => {
    listed = [];
    renderPortal("/pedidos");

    expect(
      await screen.findByText("Você ainda não tem pedidos"),
    ).toBeInTheDocument();
  });

  it("says when the filters match no order and keeps them usable", async () => {
    renderPortal("/pedidos?status=SUBMITTING&q=garanhuns");

    expect(
      await screen.findByText("Nenhum pedido encontrado para esses filtros"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: "Buscar por cliente" }),
    ).toBeEnabled();
  });

  it("offers a retry when the list fails to load", async () => {
    failNextList = true;
    const { user } = renderPortal("/pedidos");

    expect(
      await screen.findByText("Não foi possível carregar os pedidos."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await ordersTable()).toBeInTheDocument();
  });

  it.each([
    ["%20%20eletro%20%20", "eletro"],
    ["a".repeat(120), "a".repeat(100)],
  ])(
    "trims and limits the text read from the address: %s",
    async (raw, sent) => {
      renderPortal(`/pedidos?q=${raw}`);

      await waitFor(() => {
        expect(listCalls.at(-1)?.get("q")).toBe(sent);
      });
      expect(listCalls.every((params) => params.get("q") === sent)).toBe(true);
      expect(
        screen.getByRole("searchbox", { name: "Buscar por cliente" }),
      ).toHaveValue(sent);
    },
  );

  it("sends no text when the address holds only spaces", async () => {
    renderPortal("/pedidos?q=%20%20");

    await ordersTable();
    expect(listCalls.length).toBeGreaterThan(0);
    expect(listCalls.every((params) => !params.has("q"))).toBe(true);
  });

  it("asks again when the seller returns after the order changed", async () => {
    const { user } = renderPortal("/pedidos");
    expect(rowOf(await ordersTable(), 5)).toHaveTextContent("Rascunho");

    await user.click(
      within(rowOf(await ordersTable(), 5)).getByRole("link", {
        name: "Ver pedido #5",
      }),
    );
    expect(
      await screen.findByRole("link", { name: "Continuar montando" }),
    ).toBeInTheDocument();

    sentElsewhere.add(5);
    await user.click(
      screen.getByRole("link", { name: "Voltar para Meus pedidos" }),
    );
    await waitFor(() => {
      expect(
        rowOf(screen.getByRole("table", { name: "Meus pedidos" }), 5),
      ).toHaveTextContent("Enviado ao ERP");
    });

    await user.click(
      within(
        rowOf(screen.getByRole("table", { name: "Meus pedidos" }), 5),
      ).getByRole("link", { name: "Ver pedido #5" }),
    );
    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    await waitFor(() => {
      expect(summary).toHaveTextContent("Enviado ao ERP");
    });
    expect(
      screen.queryByRole("link", { name: "Continuar montando" }),
    ).not.toBeInTheDocument();
  });
});

describe("F09 / US-009 the order detail", () => {
  it("opens from the list and shows customer, status, source, creator, items, and history", async () => {
    const { router, user } = renderPortal("/pedidos");
    const table = await ordersTable();

    await user.click(
      within(rowOf(table, 8)).getByRole("link", { name: "Ver pedido #8" }),
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedido #8" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/pedidos/8/detalhes");
    const summary = screen.getByRole("region", { name: "Resumo do pedido" });
    for (const text of [
      "Instaladora Garanhuns Ltda",
      "C0016",
      "Bloqueado por crédito",
      money(2_500_000),
      "Portal",
      "Marina Costa",
      "02/12/2026",
    ])
      expect(summary).toHaveTextContent(text);
    expect(within(summary).getByLabelText("sem número do ERP")).toBeVisible();

    const items = screen.getByRole("table", { name: "Itens do pedido" });
    const cable = within(items)
      .getAllByRole("row")
      .find((row) => within(row).queryByText("Cabo flexível 2,5 mm"));
    expect(cable).toHaveTextContent("3");
    expect(cable).toHaveTextContent("RL");
    expect(cable).toHaveTextContent(money(18_990));
    expect(cable).toHaveTextContent(money(56_970));

    const history = await screen.findByRole("list", {
      name: "Histórico do pedido",
    });
    const [created, blocked] = within(history).getAllByRole("listitem");
    expect(created).toHaveTextContent("Criado como Rascunho");
    expect(created).toHaveTextContent("02/12/2026 10:00");
    expect(created).toHaveTextContent("por Marina Costa");
    expect(blocked).toHaveTextContent("Rascunho → Bloqueado por crédito");
    expect(blocked).toHaveTextContent("02/12/2026 10:05");
    expect(blocked).toHaveTextContent("Limite insuficiente.");
  });

  it("keeps the summary and items when the history fails, and retries it", async () => {
    failNextHistory = true;
    const { user } = renderPortal("/pedidos/8/detalhes");

    expect(
      await screen.findByText("Não foi possível carregar o histórico."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Resumo do pedido" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: "Itens do pedido" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByRole("list", { name: "Histórico do pedido" }),
    ).toBeInTheDocument();
  });

  it("names a change without a user as Sistema", async () => {
    renderPortal("/pedidos/8/detalhes");

    const history = await screen.findByRole("list", {
      name: "Histórico do pedido",
    });
    expect(within(history).getAllByRole("listitem")[1]).toHaveTextContent(
      "por Sistema",
    );
  });

  it("shows the PDF source", async () => {
    renderPortal("/pedidos/7/detalhes");

    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    expect(summary).toHaveTextContent("PDF");
    expect(summary).toHaveTextContent("98123");
  });

  it.each([
    ["44", "Você não tem acesso a este pedido"],
    ["999", "Pedido não encontrado"],
  ])("explains a detail answer for order %s", async (id, message) => {
    renderPortal(`/pedidos/${id}/detalhes`);

    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it("treats an address id that is not an order as not found, without asking", async () => {
    renderPortal("/pedidos/abc/detalhes");

    expect(
      await screen.findByText("Pedido não encontrado"),
    ).toBeInTheDocument();
    expect(historyCalls).toBe(0);
  });

  it("offers a retry when the detail fails to load", async () => {
    renderPortal("/pedidos/55/detalhes");

    expect(
      await screen.findByText("Não foi possível carregar o pedido."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
  });
});

describe("F09 / US-009 shortcuts only for who may edit", () => {
  it("offers Continuar montando on the seller's own draft and opens the order screen", async () => {
    const { router, user } = renderPortal("/pedidos/5/detalhes");

    const shortcut = await screen.findByRole("link", {
      name: "Continuar montando",
    });
    expect(shortcut).toHaveAttribute("href", "/pedidos/5");
    expect(
      screen.queryByRole("link", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();

    await user.click(shortcut);
    expect(router.state.location.pathname).toBe("/pedidos/5");
  });

  it("offers Tentar de novo on the seller's failed submission", async () => {
    renderPortal("/pedidos/9/detalhes");

    expect(
      await screen.findByRole("link", { name: "Tentar de novo" }),
    ).toHaveAttribute("href", "/pedidos/9");
    expect(
      screen.queryByRole("link", { name: "Continuar montando" }),
    ).not.toBeInTheDocument();
  });

  it("keeps the manager's order read-only for the seller", async () => {
    renderPortal("/pedidos/8/detalhes");

    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    expect(summary).toHaveTextContent("Marina Costa");
    expect(
      screen.queryByRole("link", { name: "Continuar montando" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    [7, "SENT_TO_ERP"],
    [6, "SUBMITTING"],
  ])("offers no shortcut on order %s (%s)", async (id) => {
    renderPortal(`/pedidos/${String(id)}/detalhes`);

    await screen.findByRole("region", { name: "Resumo do pedido" });
    expect(
      screen.queryByRole("link", { name: "Continuar montando" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
  });
});

describe("F09 / US-009 the customer's portal orders in the record", () => {
  it("lists number, date, status, total, and creator, and opens the detail", async () => {
    const { router, user } = renderPortal("/clientes/C0016");

    const block = await screen.findByRole("region", {
      name: "Pedidos deste cliente no portal",
    });
    const table = await within(block).findByRole("table", {
      name: "Pedidos deste cliente no portal",
    });
    expect(shownIds(table)).toEqual([9, 8]);
    const blocked = rowOf(table, 8);
    expect(blocked).toHaveTextContent("02/12/2026");
    expect(blocked).toHaveTextContent("Bloqueado por crédito");
    expect(blocked).toHaveTextContent(money(2_500_000));
    // The manager created it for Patrícia's customer: the record shows her as creator.
    expect(blocked).toHaveTextContent("Marina Costa");
    expect(rowOf(table, 9)).toHaveTextContent("Patrícia Lins");
    expect(listCalls.at(-1)?.get("customerCode")).toBe("C0016");

    await user.click(
      within(blocked).getByRole("link", { name: "Ver pedido #8" }),
    );
    expect(router.state.location.pathname).toBe("/pedidos/8/detalhes");
  });

  it("says when the customer has no portal orders", async () => {
    listed = [];
    renderPortal("/clientes/C0016");

    expect(
      await screen.findByText("Nenhum pedido deste cliente no portal"),
    ).toBeInTheDocument();
  });

  it("keeps the record visible when the orders fail to load, and retries them", async () => {
    failNextList = true;
    const { user } = renderPortal("/clientes/C0016");

    const block = await screen.findByRole("region", {
      name: "Pedidos deste cliente no portal",
    });
    expect(
      await within(block).findByText("Não foi possível carregar os pedidos."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Instaladora Garanhuns Ltda",
      }),
    ).toBeInTheDocument();

    await user.click(
      within(block).getByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await within(block).findByRole("table", {
        name: "Pedidos deste cliente no portal",
      }),
    ).toBeInTheDocument();
  });

  // Task #36 (PRD §4.2): finance sees all customers and orders.
  it("shows finance the customer's portal orders", async () => {
    renderPortal("/clientes/C0016", "finance");

    expect(
      await screen.findByRole("region", {
        name: "Pedidos deste cliente no portal",
      }),
    ).toBeInTheDocument();
    expect(listCalls.at(-1)?.get("customerCode")).toBe("C0016");
  });
});

// Task #36 (F10, US-010, PRD §4.2): the manager and finance see the team.
describe("Task #36 Pedidos da equipe", () => {
  const teamTable = () =>
    screen.findByRole("table", { name: "Pedidos da equipe" });

  beforeEach(() => {
    server.use(
      http.get(`${API}/orders/sellers`, () =>
        HttpResponse.json({
          items: [
            { id: 3, name: "Marina Costa" },
            { id: 1, name: "Patrícia Lins" },
            { id: 2, name: "Rafael Souza" },
          ],
        }),
      ),
    );
  });

  it("shows the manager every order with a Vendedor column", async () => {
    renderPortal("/pedidos", "manager");

    const table = await teamTable();
    expect(
      screen.getByRole("heading", { level: 1, name: "Pedidos da equipe" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Vendedor" }),
    ).toBeInTheDocument();
    expect(shownIds(table)).toEqual([9, 8, 7, 6, 5]);
    expect(rowOf(table, 8)).toHaveTextContent("Marina Costa");
  });

  it("filters by seller and keeps it in the address with the other filters", async () => {
    const { router, user } = renderPortal("/pedidos?status=DRAFT", "manager");
    await teamTable();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Vendedor" }),
      "Rafael Souza",
    );

    await waitFor(() => {
      expect(listCalls.at(-1)?.get("sellerUserId")).toBe("2");
    });
    expect(listCalls.at(-1)?.get("status")).toBe("DRAFT");
    expect(router.state.location.search).toContain("vendedor=2");
    expect(router.state.location.search).toContain("status=DRAFT");
  });

  it("keeps Meus pedidos without a seller filter for a seller", async () => {
    renderPortal("/pedidos", "seller");

    await ordersTable();
    expect(
      screen.getByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Vendedor" }),
    ).not.toBeInTheDocument();
    expect(listCalls.every((call) => !call.has("sellerUserId"))).toBe(true);
  });

  it("lets finance open Pedidos da equipe", async () => {
    renderPortal("/pedidos", "finance");

    expect(shownIds(await teamTable())).toEqual([9, 8, 7, 6, 5]);
  });

  it("shows finance a draft without any action to build, edit, or send", async () => {
    server.use(
      http.get(`${API}/orders/:id`, ({ params }) => {
        const order = allOrders.find((o) => o.id === Number(params.id));
        return order
          ? HttpResponse.json({ ...detailOf(order), canEdit: false })
          : HttpResponse.json({ status: 404 }, { status: 404 });
      }),
    );
    renderPortal("/pedidos/5/detalhes", "finance");
    await screen.findByRole("region", { name: "Resumo do pedido" });
    for (const name of ["Continuar montando", "Tentar de novo"])
      expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Novo pedido" }),
    ).not.toBeInTheDocument();
  });
});

// Task #38 (F08, RN-12): the seller cancels a draft or credit-blocked order.
describe("Task #38 cancelling an order from the detail", () => {
  const REASON = "Cliente desistiu da compra.";
  let cancelBodies: unknown[];
  let cancelled: Map<number, string | null>;
  let refuseCancel: boolean;

  beforeEach(() => {
    cancelBodies = [];
    cancelled = new Map();
    refuseCancel = false;
    const stateOf = (id: number) => {
      const order = allOrders.find((o) => o.id === id);
      if (!order) return undefined;
      return {
        // The seller may edit every order of this block (the API's canEdit).
        ...detailOf(order),
        canEdit: true,
        status: cancelled.has(id) ? "CANCELLED" : order.status,
      };
    };
    server.use(
      http.post(`${API}/orders/:id/cancel`, async ({ params, request }) => {
        const id = Number(params.id);
        const body = (await request.json()) as { reason?: string };
        cancelBodies.push(body);
        if (refuseCancel)
          return HttpResponse.json({ status: 409 }, { status: 409 });
        cancelled.set(id, body.reason ?? null);
        return HttpResponse.json(stateOf(id));
      }),
      http.get(`${API}/orders/:id`, ({ params }) => {
        const state = stateOf(Number(params.id));
        return state
          ? HttpResponse.json(state)
          : HttpResponse.json({ status: 404 }, { status: 404 });
      }),
      http.get(`${API}/orders/:id/history`, ({ params }) => {
        const id = Number(params.id);
        const order = allOrders.find((o) => o.id === id);
        if (!order) return HttpResponse.json({ status: 404 }, { status: 404 });
        const items = cancelled.has(id)
          ? [
              ...historyOf(order),
              {
                from: order.status,
                to: "CANCELLED",
                at: "2026-12-10T13:00:00.000Z",
                user: patricia,
                note: cancelled.get(id) ?? null,
              },
            ]
          : historyOf(order);
        return HttpResponse.json({ items });
      }),
    );
  });

  it("cancels a credit-blocked order with a reason after the confirmation", async () => {
    const { user } = renderPortal("/pedidos/8/detalhes");

    await user.click(
      await screen.findByRole("button", { name: "Cancelar pedido" }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(
        "Cancelar este pedido? Ele não poderá ser enviado depois.",
      ),
    ).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText("Motivo (opcional)"), REASON);
    await user.click(
      within(dialog).getByRole("button", { name: "Confirmar cancelamento" }),
    );

    await waitFor(() => {
      expect(cancelBodies).toEqual([{ reason: REASON }]);
    });
    const summary = await screen.findByRole("region", {
      name: "Resumo do pedido",
    });
    expect(await within(summary).findByText("Cancelado")).toBeInTheDocument();
    const history = await screen.findByRole("list", {
      name: "Histórico do pedido",
    });
    expect(
      await within(history).findByText("Bloqueado por crédito → Cancelado"),
    ).toBeInTheDocument();
    expect(within(history).getByText(REASON)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancelar pedido" }),
    ).not.toBeInTheDocument();
  });

  it("offers no cancellation for an order sent to the ERP", async () => {
    renderPortal("/pedidos/7/detalhes");
    await screen.findByRole("region", { name: "Resumo do pedido" });
    expect(
      screen.queryByRole("button", { name: "Cancelar pedido" }),
    ).not.toBeInTheDocument();
  });

  it("offers no cancellation for an order awaiting finance", async () => {
    // Order 5 as if forwarded to finance (task #34), still editable by its seller.
    const awaiting = { ...allOrders[4], status: "AWAITING_FINANCE" };
    server.use(
      http.get(`${API}/orders/5`, () =>
        HttpResponse.json({ ...detailOf(awaiting), canEdit: true }),
      ),
    );
    renderPortal("/pedidos/5/detalhes");

    await screen.findByRole("region", { name: "Resumo do pedido" });
    expect(
      screen.queryByRole("button", { name: "Cancelar pedido" }),
    ).not.toBeInTheDocument();
  });

  it("refuses a reason over 500 characters without a request", async () => {
    const { user } = renderPortal("/pedidos/5/detalhes");

    await user.click(
      await screen.findByRole("button", { name: "Cancelar pedido" }),
    );
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByLabelText("Motivo (opcional)"));
    await user.paste("x".repeat(501));
    await user.click(
      within(dialog).getByRole("button", { name: "Confirmar cancelamento" }),
    );

    expect(
      within(dialog).getByText("O motivo pode ter até 500 caracteres."),
    ).toBeInTheDocument();
    expect(cancelBodies).toEqual([]);
  });

  it("shows a message in the dialog when the cancellation fails", async () => {
    refuseCancel = true;
    const { user } = renderPortal("/pedidos/5/detalhes");

    await user.click(
      await screen.findByRole("button", { name: "Cancelar pedido" }),
    );
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Confirmar cancelamento" }),
    );

    expect(
      await within(dialog).findByText(
        "Não foi possível cancelar o pedido. Tente novamente.",
      ),
    ).toBeInTheDocument();
    expect(cancelBodies).toEqual([{}]);
  });

  it("filters Meus pedidos by Cancelado", async () => {
    const { router, user } = renderPortal("/pedidos");
    await ordersTable();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status" }),
      "Cancelado",
    );

    await waitFor(() => {
      expect(listCalls.at(-1)?.get("status")).toBe("CANCELLED");
    });
    expect(router.state.location.search).toBe("?status=CANCELLED");
  });
});
