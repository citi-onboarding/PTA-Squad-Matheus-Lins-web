import { QueryClientProvider } from "@tanstack/react-query";
import {
  act,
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
  vi,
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
  manager: { id: 2, name: "Fernanda", email: "f@x.test", role: "MANAGER" },
  finance: { id: 3, name: "Sérgio", email: "s@x.test", role: "FINANCE" },
  admin: { id: 4, name: "Lucas", email: "l@x.test", role: "ADMIN" },
  // The manager (id 2) back with a seller role, as after a role change.
  managerAsSeller: {
    id: 2,
    name: "Fernanda",
    email: "f@x.test",
    role: "SELLER",
  },
} as const;
type Actor = keyof typeof users;

const summary = (overrides: Record<string, unknown>) => ({
  code: "C0016",
  legalName: "Instaladora Garanhuns Ltda",
  cnpj: "46042350000111",
  city: "Garanhuns",
  state: "PE",
  sellerCode: "Patrícia Lins",
  status: "ACTIVE",
  availableLimitCents: 250_000,
  ...overrides,
});

const detail = (overrides: Record<string, unknown> = {}) => ({
  ...summary({}),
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
  ...overrides,
});

/** C0016 as the ERP answers a refresh: now blocked, with less limit left. */
const refreshed = detail({
  status: "BLOCKED",
  openAmountCents: 650_000,
  availableLimitCents: 100_000,
  lastUpdatedAt: "2026-12-02T15:08:00.000Z",
});

const records: Record<string, ReturnType<typeof detail>> = {
  C0016: detail(),
  C0020: detail({
    code: "C0020",
    legalName: "Eletro Bloqueada SA",
    status: "BLOCKED",
  }),
  C0030: detail({
    code: "C0030",
    legalName: "Comercial Inativa Ltda",
    status: "INACTIVE",
    overdueAmountCents: 0,
    overdueReceivables: [],
  }),
  C0040: detail({
    code: "C0040",
    legalName: "Construtora Negativa Ltda",
    availableLimitCents: -200_000,
    openAmountCents: 900_000,
    overdueAmountCents: 300_000,
  }),
  C0050: detail({
    code: "C0050",
    legalName: "Revenda Sem Limite Ltda",
    creditLimitCents: 0,
    availableLimitCents: -100_000,
    openAmountCents: 100_000,
    overdueAmountCents: 0,
    overdueReceivables: [],
  }),
};

const synced = (lastSuccessAt: string, lastResult = "SUCCESS") => ({
  lastSuccessAt,
  lastAttemptAt: lastSuccessAt,
  lastResult,
});

/** Sync times in UTC; 17:00Z is 14:00 in Recife. */
const syncOk = {
  customers: synced("2026-11-30T18:00:00.000Z"),
  products: synced("2026-11-30T17:00:00.000Z"),
  receivables: synced("2026-11-30T18:30:00.000Z"),
};

// Each page here waits for the session, the sync status, and its own data
// through the real router; under coverage instrumentation the first render can
// exceed the 1 s default. The describe blocks allow 15 s per test, above this
// 5 s wait, so a slow machine reports the missing element instead of a bare
// test timeout.
beforeAll(() => configure({ asyncUtilTimeout: 5_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

let customerCalls: (string | null)[] = [];
let failNextSearch = false;
let failNextRecord = false;
let recordCalls = 0;
let refreshCalls = 0;
/** How the next refresh answers; each test may replace it. */
let refreshReply: () => Response | Promise<Response>;

beforeEach(() => {
  refreshCalls = 0;
  refreshReply = () => HttpResponse.json(refreshed);
  customerCalls = [];
  failNextSearch = false;
  failNextRecord = false;
  recordCalls = 0;
  server.use(
    http.get(`${API}/auth/me`, ({ request }) => {
      const actor = request.headers
        .get("Authorization")
        ?.replace("Bearer token-", "");
      const user = users[actor as Actor];
      return user
        ? HttpResponse.json(user)
        : HttpResponse.json({ status: 401 }, { status: 401 });
    }),
    http.get(`${API}/sync/status`, () => HttpResponse.json(syncOk)),
    http.get(`${API}/customers`, ({ request }) => {
      const q = new URL(request.url).searchParams.get("q");
      customerCalls.push(q);
      if (failNextSearch) {
        failNextSearch = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      if (q === null) {
        // The manager-turned-seller does not have C0016 in the portfolio.
        const asSeller =
          request.headers.get("Authorization") ===
          "Bearer token-managerAsSeller";
        return HttpResponse.json({
          items: Object.values(records).filter(
            (record) => !(asSeller && record.code === "C0016"),
          ),
        });
      }
      if (q === "nada") return HttpResponse.json({ items: [] });
      return HttpResponse.json({ items: [summary({})] });
    }),
    http.post(
      `${API}/auth/logout`,
      () => new HttpResponse(null, { status: 204 }),
    ),
    http.post(`${API}/customers/:code/refresh`, () => {
      refreshCalls += 1;
      return refreshReply();
    }),
    http.get(`${API}/customers/:code`, ({ params, request }) => {
      const code = String(params.code);
      recordCalls += 1;
      // C0016 is outside the portfolio of the manager-turned-seller (RN-08).
      if (
        code === "C0016" &&
        request.headers.get("Authorization") === "Bearer token-managerAsSeller"
      )
        return HttpResponse.json({ status: 403 }, { status: 403 });
      if (code === "C0099")
        return HttpResponse.json({ status: 403 }, { status: 403 });
      if (failNextRecord) {
        failNextRecord = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      const record = records[code];
      return record
        ? HttpResponse.json(record)
        : HttpResponse.json({ status: 404 }, { status: 404 });
    }),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

/** jsdom has no layout; this simulates a screen at least 1280 px wide. */
function useWideScreen() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(min-width: 1280px)",
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

function renderPortal(path: string, actor: Actor = "seller") {
  setSessionToken(`token-${actor}`);
  const client = createBrowserApiClient({ baseUrl: API });
  // The production cache settings (fresh for 60 s), without automatic retries.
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

async function search(user: ReturnType<typeof userEvent.setup>, term: string) {
  const field = await screen.findByRole("searchbox", {
    name: "Buscar cliente",
  });
  await user.clear(field);
  await user.type(field, term);
  await user.click(screen.getByRole("button", { name: "Buscar" }));
}

describe("F04 / US-004 customer search", { timeout: 15_000 }, () => {
  it("opens with the whole portfolio", async () => {
    renderPortal("/clientes");

    expect(
      await screen.findByRole("link", { name: /Instaladora Garanhuns Ltda/ }),
    ).toBeInTheDocument();
    expect(customerCalls[0]).toBeNull();
  });

  it("sends the term to the API, keeps it in the URL, and shows each result's fields", async () => {
    const { router, user } = renderPortal("/clientes");

    await search(user, "Garanhuns");

    await waitFor(() =>
      expect(router.state.location.search).toBe("?q=Garanhuns"),
    );
    expect(customerCalls).toContain("Garanhuns");
    const result = await screen.findByRole("link", {
      name: /Instaladora Garanhuns Ltda/,
    });
    expect(within(result).getByText("C0016")).toBeInTheDocument();
    expect(within(result).getByText("46.042.350/0001-11")).toBeInTheDocument();
    expect(within(result).getByText("Garanhuns/PE")).toBeInTheDocument();
    expect(within(result).getByText("Ativo")).toBeInTheDocument();
    expect(within(result).getByText(money(250_000))).toBeInTheDocument();
  });

  it("sends a CNPJ with punctuation unchanged", async () => {
    const { user } = renderPortal("/clientes");

    await search(user, "46.042.350/0001-11");

    await waitFor(() => expect(customerCalls).toContain("46.042.350/0001-11"));
  });

  it("searches while the user types, without Enter, replacing the URL", async () => {
    const { router, user } = renderPortal("/clientes");
    const field = await screen.findByRole("searchbox", {
      name: "Buscar cliente",
    });
    await screen.findByRole("link", { name: /Instaladora Garanhuns Ltda/ });

    await user.type(field, "Garanhuns");

    await waitFor(() =>
      expect(router.state.location.search).toBe("?q=Garanhuns"),
    );
    expect(router.state.historyAction).toBe("REPLACE");
    await waitFor(() => expect(customerCalls.at(-1)).toBe("Garanhuns"));
    // One request after the pause, not one per typed character.
    expect(customerCalls.length).toBeLessThan(1 + "Garanhuns".length);
    expect(field).toHaveFocus();
  });

  it("lists the whole portfolio again when the field is cleared, without Enter", async () => {
    const { router, user } = renderPortal("/clientes?q=Garanhuns");
    const field = await screen.findByRole("searchbox", {
      name: "Buscar cliente",
    });
    await screen.findByRole("link", { name: /Instaladora Garanhuns Ltda/ });
    customerCalls = [];

    await user.clear(field);

    await waitFor(() => expect(router.state.location.search).toBe(""));
    await waitFor(() => expect(customerCalls).toContain(null));
    expect(
      await screen.findByRole("link", { name: /Construtora Negativa Ltda/ }),
    ).toBeInTheDocument();
  });

  it("keeps the previous results while the next search loads", async () => {
    let answer = () => undefined as void;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    server.use(
      http.get(`${API}/customers`, async ({ request }) => {
        if (new URL(request.url).searchParams.get("q") !== "Recife") return;
        await answered;
        return HttpResponse.json({
          items: [
            summary({
              code: "C0077",
              legalName: "Recife Elétrica Ltda",
              city: "Recife",
            }),
          ],
        });
      }),
    );
    const { user } = renderPortal("/clientes");
    await screen.findByRole("link", { name: /Instaladora Garanhuns Ltda/ });

    await search(user, "Recife");

    expect(
      await screen.findByText("Atualizando resultados…"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Instaladora Garanhuns Ltda/ }),
    ).toBeInTheDocument();
    answer();
    expect(
      await screen.findByRole("link", { name: /Recife Elétrica Ltda/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Atualizando resultados…")).toBeNull();
  });

  it("hides the seller from sellers", async () => {
    renderPortal("/clientes?q=Garanhuns", "seller");
    const sellerResult = await screen.findByRole("link", {
      name: /Garanhuns Ltda/,
    });
    expect(
      within(sellerResult).queryByText(/Vendedor/),
    ).not.toBeInTheDocument();
  });

  it.each(["manager", "finance"] as const)(
    "shows the seller to %s",
    async (actor) => {
      renderPortal("/clientes?q=Garanhuns", actor);

      const result = await screen.findByRole("link", {
        name: /Garanhuns Ltda/,
      });
      expect(within(result).getByText(/Vendedor/)).toBeInTheDocument();
      expect(within(result).getByText(/Patrícia Lins/)).toBeInTheDocument();
    },
  );

  it("shows the results as a table with headers on a wide screen", async () => {
    useWideScreen();
    renderPortal("/clientes?q=Garanhuns", "manager");

    const table = await screen.findByRole("table", {
      name: "Resultados da busca",
    });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual([
      "Razão social",
      "Código",
      "CNPJ",
      "Cidade/UF",
      "Status",
      "Limite disponível",
      "Vendedor",
    ]);
    const row = within(table)
      .getByRole("link", { name: "Instaladora Garanhuns Ltda" })
      .closest("tr") as HTMLElement;
    expect(
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual([
      "Instaladora Garanhuns Ltda",
      "C0016",
      "46.042.350/0001-11",
      "Garanhuns/PE",
      "Ativo",
      // Raw textContent keeps the no-break space, unlike the text matchers.
      reais(250_000),
      "Patrícia Lins",
    ]);
  });

  it("has no Vendedor column for a seller on a wide screen", async () => {
    useWideScreen();
    renderPortal("/clientes?q=Garanhuns", "seller");

    const table = await screen.findByRole("table", {
      name: "Resultados da busca",
    });
    expect(
      within(table).queryByRole("columnheader", { name: "Vendedor" }),
    ).toBeNull();
  });

  it("highlights a negative available limit in the cards", async () => {
    renderPortal("/clientes");

    const negative = await screen.findByRole("link", {
      name: /Construtora Negativa Ltda/,
    });
    expect(within(negative).getByText(money(-200_000))).toHaveClass(
      "text-error",
    );
    expect(within(negative).getByText("Acima do limite")).toBeInTheDocument();
    const positive = screen.getByRole("link", {
      name: /Instaladora Garanhuns Ltda/,
    });
    expect(within(positive).getByText(money(250_000))).not.toHaveClass(
      "text-error",
    );
    expect(within(positive).queryByText("Acima do limite")).toBeNull();
  });

  it("highlights a negative available limit in the table on a wide screen", async () => {
    useWideScreen();
    renderPortal("/clientes");

    const negative = await screen.findByRole("row", {
      name: /Construtora Negativa Ltda/,
    });
    expect(within(negative).getByText(money(-200_000))).toHaveClass(
      "text-error",
    );
    expect(within(negative).getByText("Acima do limite")).toBeInTheDocument();
    const positive = screen.getByRole("row", {
      name: /Instaladora Garanhuns Ltda/,
    });
    expect(within(positive).getByText(money(250_000))).not.toHaveClass(
      "text-error",
    );
    expect(within(positive).queryByText("Acima do limite")).toBeNull();
  });

  it("shows the empty state when nothing matches", async () => {
    const { user } = renderPortal("/clientes");

    await search(user, "nada");

    expect(
      await screen.findByText("Nenhum cliente encontrado"),
    ).toBeInTheDocument();
  });

  it("offers Tentar de novo when the search fails and repeats it", async () => {
    failNextSearch = true;
    const { user } = renderPortal("/clientes?q=Garanhuns");

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await screen.findByRole("link", { name: /Instaladora Garanhuns Ltda/ }),
    ).toBeInTheDocument();
  });

  it("keeps the focus in the search field after Enter", async () => {
    const { router, user } = renderPortal("/clientes");
    const field = await screen.findByRole("searchbox", {
      name: "Buscar cliente",
    });

    await user.type(field, "Garanhuns{Enter}");

    await waitFor(() =>
      expect(router.state.location.search).toBe("?q=Garanhuns"),
    );
    expect(
      screen.getByRole("searchbox", { name: "Buscar cliente" }),
    ).toHaveFocus();
  });

  it("requests the search again when the same user returns with another role (RN-08)", async () => {
    const { router, user } = renderPortal("/clientes", "manager");
    await screen.findByRole("link", { name: /Instaladora Garanhuns Ltda/ });
    expect(customerCalls).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Sair" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/entrar"));
    act(() => setSessionToken("token-managerAsSeller"));
    await act(() => router.navigate("/clientes"));

    await screen.findByRole("link", { name: /Eletro Bloqueada SA/ });
    expect(customerCalls).toHaveLength(2);
    expect(
      screen.queryByRole("link", { name: /Instaladora Garanhuns Ltda/ }),
    ).toBeNull();
  });

  it("requests the search again for a new session without Sair, as after a 401 (RN-08)", async () => {
    renderPortal("/clientes", "manager");
    await screen.findByRole("link", { name: /Instaladora Garanhuns Ltda/ });

    // A 401 discards the token without clearing the cache; the same user
    // then signs in again with another role.
    act(() => setSessionToken("token-managerAsSeller"));

    await waitFor(() => expect(customerCalls).toHaveLength(2));
    await screen.findByRole("link", { name: /Eletro Bloqueada SA/ });
    expect(
      screen.queryByRole("link", { name: /Instaladora Garanhuns Ltda/ }),
    ).toBeNull();
  });

  it("requests the record again when the same user returns with another role (RN-08)", async () => {
    const { router, user } = renderPortal("/clientes/C0016", "manager");
    await screen.findByRole("heading", {
      level: 1,
      name: "Instaladora Garanhuns Ltda",
    });

    await user.click(screen.getByRole("button", { name: "Sair" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/entrar"));
    act(() => setSessionToken("token-managerAsSeller"));
    await act(() => router.navigate("/clientes/C0016"));

    expect(
      await screen.findByText("Você não tem acesso a este cliente"),
    ).toBeInTheDocument();
    expect(recordCalls).toBe(2);
  });

  it("requests the customers again when another user signs in on the same tab (RN-08)", async () => {
    renderPortal("/clientes", "seller");
    await screen.findByRole("link", { name: /Instaladora Garanhuns Ltda/ });
    expect(customerCalls).toHaveLength(1);

    act(() => setSessionToken("token-manager"));

    // The name also shows in the account pill; the user card is enough here.
    await waitFor(() =>
      expect(
        screen.getByRole("group", { name: "Usuário conectado" }),
      ).toHaveTextContent("Fernanda"),
    );
    await waitFor(() => expect(customerCalls).toHaveLength(2));
  });

  it("opens the record when a result is activated", async () => {
    const { router, user } = renderPortal("/clientes?q=Garanhuns");

    await user.click(
      await screen.findByRole("link", { name: /Garanhuns Ltda/ }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/clientes/C0016"),
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Instaladora Garanhuns Ltda",
      }),
    ).toBeInTheDocument();
  });
});

describe(
  "F04 / US-004 / RN-01 / RN-13 customer record",
  { timeout: 15_000 },
  () => {
    it("shows the active customer's status, details, and credit in reais", async () => {
      renderPortal("/clientes/C0016");

      await screen.findByRole("heading", {
        level: 1,
        name: "Instaladora Garanhuns Ltda",
      });
      expect(screen.getByText("Ativo")).toBeInTheDocument();
      expect(screen.getByText("Instaladora")).toBeInTheDocument();
      expect(screen.getByText("Garanhuns/PE")).toBeInTheDocument();
      const credit = screen.getByRole("region", { name: "Limite disponível" });
      // The large available amount is the first one in the credit box.
      expect(within(credit).getAllByText(money(250_000))[0]).not.toHaveClass(
        "text-error",
      );
      expect(within(credit).getByText(money(1_000_000))).toBeInTheDocument();
      expect(within(credit).getByText(money(500_000))).toBeInTheDocument();
      expect(
        within(credit).getAllByText(money(250_000)).length,
      ).toBeGreaterThan(0);
      expect(
        within(credit).getByText("Limite − em aberto − vencido = disponível"),
      ).toBeInTheDocument();
      expect(
        within(credit).getByText("75% do limite utilizado"),
      ).toBeInTheDocument();
      expect(within(credit).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "75",
      );
    });

    it("enables Novo pedido for an active customer and opens the provisional page", async () => {
      const { router, user } = renderPortal("/clientes/C0016");

      await user.click(
        await screen.findByRole("link", { name: "Novo pedido" }),
      );

      await waitFor(() =>
        expect(
          `${router.state.location.pathname}${router.state.location.search}`,
        ).toBe("/pedidos/novo?cliente=C0016"),
      );
    });

    it("shows no Novo pedido to finance (PRD 4.2)", async () => {
      renderPortal("/clientes/C0016", "finance");

      await screen.findByRole("heading", {
        level: 1,
        name: "Instaladora Garanhuns Ltda",
      });
      expect(screen.queryByRole("link", { name: "Novo pedido" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Novo pedido" })).toBeNull();
    });

    it.each([
      [
        "C0020",
        "Bloqueado",
        "Cliente bloqueado: novos pedidos não são permitidos.",
      ],
      [
        "C0030",
        "Inativo",
        "Cliente inativo: novos pedidos não são permitidos.",
      ],
    ])(
      "highlights %s as %s and disables Novo pedido with the reason",
      async (code, label, reason) => {
        renderPortal(`/clientes/${code}`);

        const order = await screen.findByRole("button", {
          name: "Novo pedido",
        });
        expect(order).toBeDisabled();
        expect(order).toHaveAccessibleDescription(reason);
        expect(screen.getByText(label)).toBeInTheDocument();
      },
    );

    it("lists overdue receivables with amount, due date, and days overdue", async () => {
      renderPortal("/clientes/C0016");

      const list = await screen.findByRole("region", {
        name: "Títulos vencidos",
      });
      const row = within(list).getByText("9001").closest("li");
      expect(row).not.toBeNull();
      const item = within(row as HTMLElement);
      expect(item.getByText("1/3")).toBeInTheDocument();
      expect(item.getByText("20/11/2026")).toBeInTheDocument();
      expect(item.getByText("10 dias")).toBeInTheDocument();
      expect(item.getByText(money(250_000))).toBeInTheDocument();
    });

    it("says when there is no overdue receivable", async () => {
      renderPortal("/clientes/C0030");

      expect(
        await screen.findByText("Nenhum título vencido"),
      ).toBeInTheDocument();
    });

    it("shows a negative available limit as an alert", async () => {
      renderPortal("/clientes/C0040");

      expect(
        await screen.findByText("Cliente acima do limite"),
      ).toBeInTheDocument();
      expect(screen.getAllByText(money(-200_000)).length).toBeGreaterThan(0);
      const credit = screen.getByRole("region", { name: "Limite disponível" });
      // The large available amount is the first one in the credit box.
      expect(within(credit).getAllByText(money(-200_000))[0]).toHaveClass(
        "text-error",
      );
      expect(
        within(credit).getByText("120% do limite utilizado"),
      ).toBeInTheDocument();
      expect(within(credit).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "100",
      );
    });

    it("shows Sem limite de crédito for a zero limit with debt", async () => {
      renderPortal("/clientes/C0050");

      const credit = await screen.findByRole("region", {
        name: "Limite disponível",
      });
      expect(
        within(credit).getByText("Sem limite de crédito"),
      ).toBeInTheDocument();
      expect(within(credit).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "100",
      );
    });

    it("explains a 403", async () => {
      renderPortal("/clientes/C0099");

      expect(
        await screen.findByText("Você não tem acesso a este cliente"),
      ).toBeInTheDocument();
    });

    it("explains a 404", async () => {
      renderPortal("/clientes/C9999");

      expect(
        await screen.findByText("Cliente não encontrado"),
      ).toBeInTheDocument();
    });

    it("offers Tentar de novo when the record fails and repeats it", async () => {
      failNextRecord = true;
      const { user } = renderPortal("/clientes/C0016");

      await user.click(
        await screen.findByRole("button", { name: "Tentar de novo" }),
      );

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Instaladora Garanhuns Ltda",
        }),
      ).toBeInTheDocument();
    });
  },
);

const unavailable = "Não foi possível atualizar agora. Mostrando dados de";

async function openRecord() {
  const view = renderPortal("/clientes/C0016");
  await screen.findByRole("heading", {
    level: 1,
    name: "Instaladora Garanhuns Ltda",
  });
  return view;
}

describe(
  "F03 / US-003 / RN-01 customer record refresh",
  { timeout: 15_000 },
  () => {
    it("shows when the record data was last confirmed with the ERP", async () => {
      renderPortal("/clientes/C0016");

      expect(
        await screen.findByText("Dados de 30/11/2026 às 14:00"),
      ).toBeInTheDocument();
    });

    it("refreshes the record from the ERP and shows the refreshed status, credit, and time", async () => {
      const { user } = await openRecord();

      await user.click(screen.getByRole("button", { name: "Atualizar" }));

      expect(
        await screen.findByText("Atualizado em 02/12/2026 às 12:08"),
      ).toBeInTheDocument();
      expect(screen.getByText("Bloqueado")).toBeInTheDocument();
      const credit = screen.getByRole("region", { name: "Limite disponível" });
      expect(within(credit).getAllByText(money(100_000))[0]).toBeVisible();
      expect(screen.queryByText(/^Dados de/)).not.toBeInTheDocument();
      expect(refreshCalls).toBe(1);
      // The refresh answers the whole record; no second GET is sent.
      expect(recordCalls).toBe(1);
    });

    it("keeps Atualizado em while a later refresh runs and after it fails", async () => {
      const { user } = await openRecord();
      const button = screen.getByRole("button", { name: "Atualizar" });
      await user.click(button);
      await screen.findByText("Atualizado em 02/12/2026 às 12:08");

      let release: () => void = () => undefined;
      refreshReply = () =>
        new Promise((resolve) => {
          release = () =>
            resolve(
              HttpResponse.json(
                { status: 503, lastUpdatedAt: "2026-12-02T15:08:00.000Z" },
                { status: 503 },
              ),
            );
        });
      await user.click(button);
      await waitFor(() => expect(button).toHaveAttribute("aria-busy", "true"));
      expect(
        screen.getByText("Atualizado em 02/12/2026 às 12:08"),
      ).toBeInTheDocument();

      act(() => release());
      expect(
        await screen.findByText(`${unavailable} 02/12/2026 às 12:08`),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Atualizado em 02/12/2026 às 12:08"),
      ).toBeInTheDocument();
    });

    it("reports the button as busy while refreshing and sends no second request", async () => {
      let release: () => void = () => undefined;
      refreshReply = () =>
        new Promise((resolve) => {
          release = () => resolve(HttpResponse.json(refreshed));
        });
      const { user } = await openRecord();
      const button = screen.getByRole("button", { name: "Atualizar" });

      await user.click(button);
      await waitFor(() => expect(button).toHaveAttribute("aria-busy", "true"));
      expect(button).toHaveAccessibleName("Atualizar");
      await user.click(button);
      expect(refreshCalls).toBe(1);

      act(() => release());
      expect(
        await screen.findByText("Atualizado em 02/12/2026 às 12:08"),
      ).toBeInTheDocument();
      expect(refreshCalls).toBe(1);
    });

    it("keeps the record and announces the time of the data on screen when the ERP is unavailable (RN-15)", async () => {
      // The problem carries a newer time than the cached record; showing it
      // next to the cached values would claim they were confirmed later.
      refreshReply = () =>
        HttpResponse.json(
          { status: 503, lastUpdatedAt: "2026-12-01T13:00:00.000Z" },
          { status: 503 },
        );
      const { user } = await openRecord();

      await user.click(screen.getByRole("button", { name: "Atualizar" }));

      const message = await screen.findByText(
        `${unavailable} 30/11/2026 às 14:00`,
      );
      expect(message.closest("[role=status]")).not.toBeNull();
      expect(screen.getByText("Dados de 30/11/2026 às 14:00")).toBeVisible();
      expect(screen.queryByText("01/12/2026", { exact: false })).toBeNull();
      expect(
        screen.getByRole("heading", {
          level: 1,
          name: "Instaladora Garanhuns Ltda",
        }),
      ).toBeInTheDocument();
      const credit = screen.getByRole("region", { name: "Limite disponível" });
      expect(within(credit).getAllByText(money(250_000))[0]).toBeVisible();
      expect(screen.getByText("Ativo")).toBeInTheDocument();
    });

    it.each([
      ["a server error", 500, { status: 500 }],
      ["a 503 without a valid time", 503, { status: 503, lastUpdatedAt: "x" }],
    ])(
      "keeps the record with the time of the data on screen after %s",
      async (_case, status, body) => {
        refreshReply = () => HttpResponse.json(body, { status });
        const { user } = await openRecord();

        await user.click(screen.getByRole("button", { name: "Atualizar" }));

        expect(
          await screen.findByText(`${unavailable} 30/11/2026 às 14:00`),
        ).toBeInTheDocument();
        expect(
          screen.getByRole("heading", {
            level: 1,
            name: "Instaladora Garanhuns Ltda",
          }),
        ).toBeInTheDocument();
      },
    );

    it.each([
      [403, "Você não tem acesso a este cliente"],
      [404, "Cliente não encontrado"],
    ])(
      "replaces the record when the refresh answers %i",
      async (status, message) => {
        refreshReply = () => HttpResponse.json({ status }, { status });
        const { user } = await openRecord();

        await user.click(screen.getByRole("button", { name: "Atualizar" }));

        expect(await screen.findByText(message)).toBeInTheDocument();
        expect(
          screen.queryByRole("heading", {
            level: 1,
            name: "Instaladora Garanhuns Ltda",
          }),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByRole("region", { name: "Limite disponível" }),
        ).not.toBeInTheDocument();
      },
    );

    it("returns to sign-in without the failure message when the refresh answers 401 (ADR 0005)", async () => {
      refreshReply = () => HttpResponse.json({ status: 401 }, { status: 401 });
      const { router, user } = await openRecord();

      await user.click(screen.getByRole("button", { name: "Atualizar" }));

      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/entrar"),
      );
      expect(screen.queryByText(new RegExp(unavailable))).toBeNull();
    });
  },
);

describe("F04 / US-002 portal structure", { timeout: 15_000 }, () => {
  it("shows the oldest successful sync in the header", async () => {
    renderPortal("/clientes");

    expect(
      await screen.findByText("Sincronizado com o ERP em 30/11/2026 às 14:00"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/O ERP está fora do ar/)).not.toBeInTheDocument();
  });

  it("warns on every screen when the ERP is down", async () => {
    server.use(
      http.get(`${API}/sync/status`, () =>
        HttpResponse.json({
          ...syncOk,
          customers: { ...syncOk.customers, lastResult: "FAILURE" },
        }),
      ),
    );
    renderPortal("/clientes/C0016");

    expect(
      await screen.findByText(
        "O ERP está fora do ar. Você está vendo os dados de 30/11/2026 às 14:00",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("ERP fora do ar")).toBeInTheDocument();
  });

  it("warns that the ERP is down before any synchronization", async () => {
    server.use(
      http.get(`${API}/sync/status`, () =>
        HttpResponse.json({
          ...syncOk,
          customers: {
            lastSuccessAt: null,
            lastAttemptAt: "2026-11-30T18:00:00.000Z",
            lastResult: "FAILURE",
          },
        }),
      ),
    );
    renderPortal("/clientes");

    expect(
      await screen.findByText(
        "O ERP está fora do ar. Ainda não há dados sincronizados do ERP.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("ERP fora do ar")).toBeInTheDocument();
  });

  it("says when the ERP was never synchronized", async () => {
    server.use(
      http.get(`${API}/sync/status`, () =>
        HttpResponse.json({
          ...syncOk,
          products: {
            lastSuccessAt: null,
            lastAttemptAt: null,
            lastResult: null,
          },
        }),
      ),
    );
    renderPortal("/clientes");

    expect(
      await screen.findByText("Ainda não sincronizado com o ERP"),
    ).toBeInTheDocument();
  });

  it("keeps the page working when the sync status is unavailable", async () => {
    server.use(
      http.get(`${API}/sync/status`, () =>
        HttpResponse.json({ status: 500 }, { status: 500 }),
      ),
    );
    renderPortal("/clientes");

    expect(
      await screen.findByText("Sincronização indisponível"),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: /Instaladora Garanhuns Ltda/ }),
    ).toBeInTheDocument();
  });

  it.each([
    // F09 / US-009 adds Meus pedidos and F18 / US-018 adds Triagem for
    // sellers and managers.
    ["seller", ["Clientes", "Meus pedidos", "Triagem"]],
    // F24 / US-024 adds Documentos recebidos for the manager and finance.
    [
      "manager",
      [
        "Painel",
        "Clientes",
        "Pedidos da equipe",
        "Triagem",
        "Clientes em risco",
        "Contratos",
        "Documentos recebidos",
      ],
    ],
    // Task #36 (US-010, §4.2): "Pedidos da equipe" for the manager and finance.
    // F08 / US-008 adds Fila do financeiro for finance only.
    [
      "finance",
      [
        "Painel",
        "Clientes",
        "Pedidos da equipe",
        "Clientes em risco",
        "Fila do financeiro",
        "Documentos recebidos",
      ],
    ],
    // F12 / US-012 adds Carga do histórico; task #28 adds Usuários and
    // Sincronização com o ERP for the administrator.
    ["admin", ["Carga do histórico", "Usuários", "Sincronização com o ERP"]],
  ] as const)(
    "F01 / US-001 shows only the %s's menu items and Sair",
    async (actor, items) => {
      // Admin cannot open /clientes, so it opens its home page, Usuários.
      renderPortal(actor === "admin" ? "/admin/usuarios" : "/clientes", actor);

      const menu = await screen.findByRole("navigation", {
        name: "Menu principal",
      });
      expect(
        within(menu)
          .getAllByRole("link")
          .map((link) => link.textContent?.trim()),
      ).toEqual(items);
      expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
    },
  );

  it("toggles the menu with a labelled button", async () => {
    const { user } = renderPortal("/clientes");

    const toggle = await screen.findByRole("button", { name: "Menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the drop-down with Escape and returns the focus to its button", async () => {
    const { user } = renderPortal("/clientes");

    const toggle = await screen.findByRole("button", { name: "Menu" });
    await user.click(toggle);
    // The focus is inside the open menu, as after Tab from the button.
    within(screen.getByRole("navigation", { name: "Menu principal" }))
      .getByRole("link", { name: "Clientes" })
      .focus();
    await user.keyboard("{Escape}");

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });

  it("closes the drop-down when the user clicks outside it", async () => {
    const { user } = renderPortal("/clientes");

    const toggle = await screen.findByRole("button", { name: "Menu" });
    await user.click(toggle);
    await user.click(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    );

    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
