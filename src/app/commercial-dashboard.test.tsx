import { QueryClientProvider } from "@tanstack/react-query";
import {
  configure,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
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
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { routes } from "./router";

// F13 / F14 (US-013, US-014, task #23): the commercial dashboard. MSW answers
// the backend contract of task #22 (`f13-dashboard-indicators`); fictional data.
// "Today" is Monday 2026-12-07, 12:00 in Recife: the current week is
// 2026-12-07 to 2026-12-13.

const API = "http://localhost:3001";
const NOW = new Date("2026-12-07T15:00:00.000Z");

const users = {
  manager: { id: 3, name: "Marina Costa", email: "m@x.test", role: "MANAGER" },
  finance: { id: 4, name: "Fábio Nunes", email: "f@x.test", role: "FINANCE" },
  seller: { id: 1, name: "Patrícia Lins", email: "p@x.test", role: "SELLER" },
  admin: { id: 5, name: "Lucas Moura", email: "l@x.test", role: "ADMIN" },
} as const;
type Actor = keyof typeof users;

type Week = {
  weekStart: string;
  weekEnd: string;
  totalCents: number;
  previousTotalCents: number;
  variationCents: number;
  variationPercent: number | null;
  bySeller: { sellerCode: string; sellerName: string; totalCents: number }[];
  byState: { state: string; totalCents: number }[];
  lastSyncAt: string | null;
};

const SYNCED_AT = "2026-12-07T14:30:00.000Z"; // 11:30 in Recife
const seller = (name: string, totalCents: number) => ({
  sellerCode: name,
  sellerName: name,
  totalCents,
});

/** The weeks the API knows, by Monday; any other week has no revenue. */
const weeks: Record<string, Week> = {
  "2026-12-07": {
    weekStart: "2026-12-07",
    weekEnd: "2026-12-13",
    totalCents: 1_250_000,
    previousTotalCents: 1_000_000,
    variationCents: 250_000,
    variationPercent: 25,
    bySeller: [seller("Carla", 700_000), seller("Paty", 550_000)],
    byState: [
      { state: "PE", totalCents: 900_000 },
      { state: "PB", totalCents: 350_000 },
    ],
    lastSyncAt: SYNCED_AT,
  },
  "2026-11-30": {
    weekStart: "2026-11-30",
    weekEnd: "2026-12-06",
    totalCents: 1_000_000,
    previousTotalCents: 0,
    variationCents: 1_000_000,
    variationPercent: null,
    bySeller: [seller("Paty", 600_000), seller("Carla", 400_000)],
    byState: [{ state: "RN", totalCents: 1_000_000 }],
    lastSyncAt: SYNCED_AT,
  },
};

/** The Monday of the week of a civil date, as the API computes it. */
function mondayOf(day: string): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

function sundayOf(monday: string): string {
  const date = new Date(`${monday}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 6);
  return date.toISOString().slice(0, 10);
}

function weekAnswer(day: string | null): Week {
  const monday = mondayOf(day ?? "2026-12-07");
  return (
    weeks[monday] ?? {
      weekStart: monday,
      weekEnd: sundayOf(monday),
      totalCents: 0,
      previousTotalCents: 0,
      variationCents: 0,
      variationPercent: null,
      bySeller: [],
      byState: [],
      lastSyncAt: SYNCED_AT,
    }
  );
}

const overdue = [
  {
    code: "C0021",
    legalName: "Construtora Alfa Fictícia Ltda",
    sellerCode: "Carla",
    sellerName: "Carla",
    overdueCents: 350_000,
    maxDaysLate: 45,
    overdueCount: 2,
  },
  {
    code: "C0016",
    legalName: "Instaladora Beta Fictícia Ltda",
    sellerCode: "Paty",
    sellerName: "Paty",
    overdueCents: 125_000,
    maxDaysLate: 12,
    overdueCount: 1,
  },
  {
    code: "C0030",
    legalName: "Eletro Gama Fictícia Ltda",
    sellerCode: "Carla",
    sellerName: "Carla",
    overdueCents: 80_000,
    maxDaysLate: 3,
    overdueCount: 1,
  },
];

const customerRecord = {
  code: "C0021",
  legalName: "Construtora Alfa Fictícia Ltda",
  cnpj: "46042350000111",
  city: "Recife",
  state: "PE",
  sellerCode: "Carla",
  status: "ACTIVE",
  availableLimitCents: 250_000,
  segment: "Construtora",
  registeredAt: "2021-12-20T03:00:00.000Z",
  creditLimitCents: 1_000_000,
  openAmountCents: 500_000,
  overdueAmountCents: 350_000,
  lastUpdatedAt: "2026-12-07T14:00:00.000Z",
  overdueReceivables: [
    {
      number: 894_007,
      installment: "1/3",
      amountCents: 200_000,
      dueAt: "2026-10-23T03:00:00.000Z",
      daysOverdue: 45,
    },
  ],
  churnRisk: null,
};

let revenueCalls: URLSearchParams[];
let overdueCalls: URLSearchParams[];
let failNextRevenue: boolean;
let failNextOverdue: boolean;
let revenueForbidden: boolean;
let neverSynced: boolean;
let noOverdue: boolean;
let overdueForbidden: boolean;
let slowAnswers: boolean;

beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  configure({ asyncUtilTimeout: 3_000 });
});
afterAll(() => {
  vi.useRealTimers();
  configure({ asyncUtilTimeout: 1_000 });
});

beforeEach(() => {
  revenueCalls = [];
  overdueCalls = [];
  failNextRevenue = false;
  failNextOverdue = false;
  revenueForbidden = false;
  neverSynced = false;
  noOverdue = false;
  overdueForbidden = false;
  slowAnswers = false;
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
    http.get(`${API}/sync/status`, () =>
      HttpResponse.json({
        customers: {
          lastSuccessAt: null,
          lastAttemptAt: null,
          lastResult: null,
        },
        products: {
          lastSuccessAt: null,
          lastAttemptAt: null,
          lastResult: null,
        },
        receivables: {
          lastSuccessAt: null,
          lastAttemptAt: null,
          lastResult: null,
        },
      }),
    ),
    http.get(`${API}/dashboard/weekly-revenue`, async ({ request }) => {
      const params = new URL(request.url).searchParams;
      revenueCalls.push(params);
      if (slowAnswers) await delay(400);
      if (revenueForbidden)
        return HttpResponse.json({ status: 403 }, { status: 403 });
      if (failNextRevenue) {
        failNextRevenue = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      const answer = weekAnswer(params.get("week"));
      return HttpResponse.json(
        neverSynced ? { ...answer, lastSyncAt: null } : answer,
      );
    }),
    http.get(`${API}/dashboard/overdue-customers`, async ({ request }) => {
      const params = new URL(request.url).searchParams;
      overdueCalls.push(params);
      if (slowAnswers) await delay(400);
      if (overdueForbidden)
        return HttpResponse.json({ status: 403 }, { status: 403 });
      if (failNextOverdue) {
        failNextOverdue = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      const sellerCode = params.get("sellerCode");
      return HttpResponse.json(
        noOverdue
          ? []
          : overdue.filter(
              (customer) => !sellerCode || customer.sellerCode === sellerCode,
            ),
      );
    }),
    http.get(`${API}/customers/:code`, ({ params }) =>
      params.code === "C0021"
        ? HttpResponse.json(customerRecord)
        : HttpResponse.json({ status: 404 }, { status: 404 }),
    ),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
});

function renderPortal(path = "/painel", actor: Actor = "manager") {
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

/** Testing Library collapses the no-break space of `R$ 1,00`. */
const text = (element: HTMLElement) =>
  element.textContent?.replace(/\s+/g, " ").trim();

/** The value shown under a KPI label. */
async function kpi(label: string) {
  const term = await screen.findByText(label, { selector: "dt" });
  return text(term.nextElementSibling as HTMLElement);
}

/** The body rows of a table, as their cell texts. */
function rows(table: HTMLElement) {
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => text(cell)),
    );
}

describe("F13 / US-013 access to the dashboard", { timeout: 15_000 }, () => {
  it.each(["manager", "finance"] as const)(
    "shows the dashboard to %s",
    async (actor) => {
      renderPortal("/painel", actor);

      expect(
        await screen.findByRole("heading", { level: 1, name: "Painel" }),
      ).toBeInTheDocument();
      expect(await kpi("Faturamento da semana")).toBe("R$ 12.500,00");
    },
  );

  it.each(["seller", "admin"] as const)(
    "tells %s there is no access",
    async (actor) => {
      renderPortal("/painel", actor);

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
      expect(screen.queryByText("Faturamento da semana")).toBeNull();
    },
  );

  it("shows no access when the API refuses the overdue list", async () => {
    overdueForbidden = true;
    renderPortal();

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Não foi possível carregar os clientes em atraso."),
    ).toBeNull();
  });

  it("is answered by the shared default handlers other screens rely on", async () => {
    server.resetHandlers();
    server.use(
      http.get(`${API}/auth/me`, () => HttpResponse.json(users.manager)),
    );
    renderPortal();

    expect(
      await screen.findByText("Faturamento da semana", { selector: "dt" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Nenhum cliente em atraso."),
    ).toBeInTheDocument();
  });

  it("shows no access when the API answers 403", async () => {
    revenueForbidden = true;
    renderPortal();

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
  });
});

describe("F13 / US-013 the week's revenue", { timeout: 15_000 }, () => {
  it("shows the current week, its comparison, and the last update", async () => {
    renderPortal();

    expect(
      await screen.findByText("Semana de 07/12/2026 a 13/12/2026"),
    ).toBeInTheDocument();
    expect(await kpi("Faturamento da semana")).toBe("R$ 12.500,00");
    expect(await kpi("Semana anterior")).toBe("R$ 10.000,00");
    expect(await kpi("Diferença")).toBe("+R$ 2.500,00");
    expect(await kpi("Variação")).toBe("+25,0%");
    expect(
      screen.getByText("Atualizado em 07/12/2026 às 11:30"),
    ).toBeInTheDocument();
    expect(revenueCalls[0]?.get("week")).toBeNull();
  });

  it("shows no percentage when the previous week had no revenue", async () => {
    renderPortal("/painel?semana=2026-11-30");

    expect(await kpi("Diferença")).toBe("+R$ 10.000,00");
    expect(await kpi("Variação")).toBe("Sem base para %");
  });

  it("says when the ERP was never synchronized", async () => {
    neverSynced = true;
    renderPortal();

    expect(
      await screen.findByText("ERP ainda não sincronizado"),
    ).toBeInTheDocument();
  });

  it("lists sellers and states from the largest revenue", async () => {
    renderPortal();

    const sellers = await screen.findByRole("table", {
      name: "Faturamento por vendedor",
    });
    expect(rows(sellers)).toEqual([
      ["Carla", "R$ 7.000,00"],
      ["Paty", "R$ 5.500,00"],
    ]);
    expect(
      rows(screen.getByRole("table", { name: "Faturamento por estado" })),
    ).toEqual([
      ["PE", "R$ 9.000,00"],
      ["PB", "R$ 3.500,00"],
    ]);
  });

  it("says when the week had no revenue", async () => {
    renderPortal("/painel?semana=2026-11-23");

    expect(
      await screen.findByText("Nenhum faturamento nesta semana."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("table", { name: "Faturamento por vendedor" }),
    ).toBeNull();
  });
});

describe("F13 / US-013 choosing another week", { timeout: 15_000 }, () => {
  it("moves every number to the previous week and keeps it in the address", async () => {
    const { router, user } = renderPortal();
    await screen.findByText("Semana de 07/12/2026 a 13/12/2026");

    await user.click(screen.getByRole("button", { name: "Semana anterior" }));

    expect(
      await screen.findByText("Semana de 30/11/2026 a 06/12/2026"),
    ).toBeInTheDocument();
    expect(await kpi("Faturamento da semana")).toBe("R$ 10.000,00");
    await waitFor(() =>
      expect(
        rows(screen.getByRole("table", { name: "Faturamento por vendedor" })),
      ).toEqual([
        ["Paty", "R$ 6.000,00"],
        ["Carla", "R$ 4.000,00"],
      ]),
    );
    expect(
      rows(screen.getByRole("table", { name: "Faturamento por estado" })),
    ).toEqual([["RN", "R$ 10.000,00"]]);
    expect(revenueCalls.at(-1)?.get("week")).toBe("2026-11-30");
    expect(router.state.location.search).toContain("semana=2026-11-30");
  });

  it("shows the week of a date typed as dd/mm/yyyy, with the slashes put in", async () => {
    const { user } = renderPortal();
    const field = await screen.findByLabelText("Escolher semana");

    await user.clear(field);
    await user.type(field, "02122026");

    expect(field).toHaveValue("02/12/2026");
    expect(
      await screen.findByText("Semana de 30/11/2026 a 06/12/2026"),
    ).toBeInTheDocument();
    expect(revenueCalls.at(-1)?.get("week")).toBe("2026-12-02");
  });

  it("shows the chosen day in the field as dd/mm/yyyy", async () => {
    const { user } = renderPortal();
    const field = await screen.findByLabelText("Escolher semana");
    expect(field).toHaveValue("07/12/2026");

    await user.click(screen.getByRole("button", { name: "Semana anterior" }));

    expect(
      await screen.findByText("Semana de 30/11/2026 a 06/12/2026"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Escolher semana")).toHaveValue("30/11/2026");
  });

  it("refuses a date that does not exist and keeps the week", async () => {
    const { user } = renderPortal();
    const field = await screen.findByLabelText("Escolher semana");
    await screen.findByText("Semana de 07/12/2026 a 13/12/2026");

    await user.clear(field);
    await user.type(field, "31022026");

    expect(await screen.findByText("Data inválida.")).toBeInTheDocument();
    expect(field).toHaveAccessibleDescription("Data inválida.");
    expect(
      screen.getByText("Semana de 07/12/2026 a 13/12/2026"),
    ).toBeInTheDocument();
    expect(revenueCalls.map((call) => call.get("week"))).not.toContain(
      "2026-02-31",
    );
  });

  it("refuses a date after today and keeps the week", async () => {
    const { user } = renderPortal();
    const field = await screen.findByLabelText("Escolher semana");
    await screen.findByText("Semana de 07/12/2026 a 13/12/2026");

    await user.clear(field);
    await user.type(field, "08122026");

    expect(
      await screen.findByText("Escolha uma data até hoje."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Semana de 07/12/2026 a 13/12/2026"),
    ).toBeInTheDocument();
    expect(revenueCalls.map((call) => call.get("week"))).not.toContain(
      "2026-12-08",
    );
  });

  it("keeps the focus on the week control while the week changes", async () => {
    slowAnswers = true;
    const { user } = renderPortal();
    await screen.findByText("Semana de 07/12/2026 a 13/12/2026");

    screen.getByRole("button", { name: "Semana anterior" }).focus();
    await user.keyboard("{Enter}");

    expect(
      await screen.findByText("Carregando o faturamento…"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Semana anterior" }),
    ).toHaveFocus();
    expect(
      await screen.findByText("Semana de 30/11/2026 a 06/12/2026"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Semana anterior" }),
    ).toHaveFocus();
  });

  it("asks no week and shows no message for a date still being typed", async () => {
    const { user } = renderPortal();
    const field = await screen.findByLabelText("Escolher semana");
    await screen.findByText("Semana de 07/12/2026 a 13/12/2026");
    const asked = revenueCalls.length;

    await user.clear(field);
    await user.type(field, "0212202");

    expect(field).toHaveValue("02/12/202");
    expect(field).toHaveFocus();
    expect(revenueCalls).toHaveLength(asked);
    expect(screen.queryByText("Data inválida.")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Escolha uma data até hoje."),
    ).not.toBeInTheDocument();
  });

  it("offers no week after the current one", async () => {
    renderPortal();
    await screen.findByText("Semana de 07/12/2026 a 13/12/2026");

    expect(
      screen.getByRole("button", { name: "Próxima semana" }),
    ).toBeDisabled();
  });

  it("ignores a week after the current one in the address", async () => {
    renderPortal("/painel?semana=2026-12-21");

    expect(
      await screen.findByText("Semana de 07/12/2026 a 13/12/2026"),
    ).toBeInTheDocument();
    expect(revenueCalls.map((call) => call.get("week"))).not.toContain(
      "2026-12-21",
    );
  });

  it("keeps the chosen week after a reload", async () => {
    renderPortal("/painel?semana=2026-11-30");

    expect(
      await screen.findByText("Semana de 30/11/2026 a 06/12/2026"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Próxima semana" }),
    ).toBeEnabled();
    expect(screen.getByLabelText("Escolher semana")).toHaveValue("30/11/2026");
  });
});

describe("F14 / US-014 overdue customers", { timeout: 15_000 }, () => {
  it("lists the overdue customers, most days late first", async () => {
    renderPortal();

    const table = await screen.findByRole("table", {
      name: "Clientes em atraso",
    });
    expect(rows(table)).toEqual([
      [
        "Construtora Alfa Fictícia Ltda",
        "C0021",
        "Carla",
        "R$ 3.500,00",
        "2",
        "45 dias",
      ],
      [
        "Instaladora Beta Fictícia Ltda",
        "C0016",
        "Paty",
        "R$ 1.250,00",
        "1",
        "12 dias",
      ],
      [
        "Eletro Gama Fictícia Ltda",
        "C0030",
        "Carla",
        "R$ 800,00",
        "1",
        "3 dias",
      ],
    ]);
  });

  it("filters by seller and opens the customer record with its overdue receivables", async () => {
    const { router, user } = renderPortal();
    await screen.findByRole("table", { name: "Clientes em atraso" });

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Vendedor" }),
      "Carla",
    );

    await waitFor(() =>
      expect(overdueCalls.at(-1)?.get("sellerCode")).toBe("Carla"),
    );
    const table = screen.getByRole("table", { name: "Clientes em atraso" });
    await waitFor(() =>
      expect(rows(table).map((row) => row[0])).toEqual([
        "Construtora Alfa Fictícia Ltda",
        "Eletro Gama Fictícia Ltda",
      ]),
    );
    expect(router.state.location.search).toContain("vendedor=Carla");

    await user.click(
      within(table).getByRole("link", {
        name: "Construtora Alfa Fictícia Ltda",
      }),
    );

    expect(router.state.location.pathname).toBe("/clientes/C0021");
    expect(
      await screen.findByRole("heading", { name: "Títulos vencidos" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("894007").length).toBeGreaterThan(0);
  });

  it("says when no customer is overdue", async () => {
    noOverdue = true;
    renderPortal();

    expect(
      await screen.findByText("Nenhum cliente em atraso."),
    ).toBeInTheDocument();
  });
});

describe("F13 / F14 failures", { timeout: 15_000 }, () => {
  it("shows a loading indicator for each block", async () => {
    slowAnswers = true;
    renderPortal();

    expect(
      await screen.findByText("Carregando o faturamento…"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Carregando os clientes em atraso…"),
    ).toBeInTheDocument();
  });

  it("offers a retry when the revenue fails and keeps the chosen week", async () => {
    failNextRevenue = true;
    const { user } = renderPortal("/painel?semana=2026-11-30");

    expect(
      await screen.findByText("Não foi possível carregar o faturamento."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByText("Semana de 30/11/2026 a 06/12/2026"),
    ).toBeInTheDocument();
    expect(revenueCalls.at(-1)?.get("week")).toBe("2026-11-30");
  });

  it("offers a retry when the overdue list fails", async () => {
    failNextOverdue = true;
    const { user } = renderPortal();

    expect(
      await screen.findByText(
        "Não foi possível carregar os clientes em atraso.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByRole("table", { name: "Clientes em atraso" }),
    ).toBeInTheDocument();
  });
});
