import { QueryClientProvider } from "@tanstack/react-query";
import { configure, render, screen, within } from "@testing-library/react";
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
import { MOTION_STORAGE_KEY } from "@/shared/lib/motion-preference";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { routes } from "./router";

// F15 (US-015, RN-08, RN-13, RN-17, card #42): the section "Evolução" of the
// dashboard. MSW answers the contract of backend PR #36
// (`GET /dashboard/monthly-revenue` and `GET /dashboard/monthly-revenue/:month`);
// fictional data. "Today" is Monday 2026-12-07 in Recife, so the API lists
// 2025-01 to 2026-12. December 2026 and March 2025 have no revenue, so the
// last month with revenue is November 2026.

const API = "http://localhost:3001";
const NOW = new Date("2026-12-07T15:00:00.000Z");
const SYNCED_AT = "2026-12-07T14:30:00.000Z"; // 11:30 in Recife

const users = {
  manager: { id: 3, name: "Marina Costa", email: "m@x.test", role: "MANAGER" },
  finance: { id: 4, name: "Fábio Nunes", email: "f@x.test", role: "FINANCE" },
  seller: { id: 1, name: "Patrícia Lins", email: "p@x.test", role: "SELLER" },
  admin: { id: 5, name: "Lucas Moura", email: "l@x.test", role: "ADMIN" },
} as const;
type Actor = keyof typeof users;

const MONTHS = Array.from({ length: 24 }, (_, index) => {
  const year = 2025 + Math.floor(index / 12);
  return `${year}-${String((index % 12) + 1).padStart(2, "0")}`;
});

/**
 * A shorter history for the calendar (card #45): 2024-12 to 2026-09, so 2024
 * has a single listed month (R$ 0,00) and both ends have unavailable months.
 */
const EARLY_MONTHS = [
  "2024-12",
  ...MONTHS.filter((month) => month <= "2026-09"),
];

const special: Record<string, number> = {
  "2025-03": 0,
  "2026-08": 12_345_678,
  "2026-11": 9_000_000,
  "2026-12": 0,
};

function monthTotal(month: string): number {
  if (allZero) return 0;
  return special[month] ?? (MONTHS.indexOf(month) + 1) * 100_000;
}

const seller = (name: string, totalCents: number) => ({
  sellerCode: name,
  sellerName: name,
  totalCents,
});

function detailAnswer(month: string) {
  const totalCents = monthTotal(month);
  if (totalCents === 0)
    return { month, totalCents, bySeller: [], byCategory: [] };
  if (month === "2026-08")
    return {
      month,
      totalCents,
      bySeller: [seller("Carla", 8_000_000), seller("Paty", 4_345_678)],
      byCategory: [
        { category: "Cabos e fios", totalCents: 6_000_000 },
        { category: "Sem categoria identificada", totalCents: 4_000_000 },
        { category: "Iluminação", totalCents: 2_345_678 },
      ],
    };
  if (month === "2026-11")
    return {
      month,
      totalCents,
      bySeller: [seller("Paty", 9_000_000)],
      byCategory: [{ category: "Sem categoria identificada", totalCents }],
    };
  return {
    month,
    totalCents,
    bySeller: [seller("Carla", totalCents)],
    byCategory: [{ category: "Cabos e fios", totalCents }],
  };
}

const quietWeek = (week: string | null) => ({
  weekStart: week === "2026-11-30" ? "2026-11-30" : "2026-12-07",
  weekEnd: week === "2026-11-30" ? "2026-12-06" : "2026-12-13",
  totalCents: 0,
  previousTotalCents: 0,
  variationCents: 0,
  variationPercent: null,
  bySeller: [],
  byState: [],
  lastSyncAt: SYNCED_AT,
});

let monthlyCalls: number;
let detailCalls: string[];
let allZero: boolean;
let neverSynced: boolean;
let monthlyForbidden: boolean;
let detailForbidden: boolean;
let failNextMonthly: boolean;
let failNextDetail: boolean;
let slowAnswers: boolean;
let oddMonth: boolean;
let listed: string[];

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
  monthlyCalls = 0;
  detailCalls = [];
  allZero = false;
  oddMonth = false;
  listed = MONTHS;
  neverSynced = false;
  monthlyForbidden = false;
  detailForbidden = false;
  failNextMonthly = false;
  failNextDetail = false;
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
    http.get(`${API}/dashboard/weekly-revenue`, ({ request }) =>
      HttpResponse.json(
        quietWeek(new URL(request.url).searchParams.get("week")),
      ),
    ),
    http.get(`${API}/dashboard/overdue-customers`, () => HttpResponse.json([])),
    http.get(`${API}/dashboard/monthly-revenue`, async ({ request }) => {
      monthlyCalls += 1;
      if (slowAnswers) await delay(400);
      if (monthlyForbidden)
        return HttpResponse.json({ status: 403 }, { status: 403 });
      if (failNextMonthly) {
        failNextMonthly = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      expect(new URL(request.url).search).toBe("");
      return HttpResponse.json({
        months: listed.map((month) => ({
          // Outside the contract: `2026-8` instead of `2026-08`.
          month: oddMonth && month === "2026-08" ? "2026-8" : month,
          totalCents: monthTotal(month),
          source: month >= "2026-10" ? "ERP" : "SPREADSHEET",
        })),
        lastSyncAt: neverSynced ? null : SYNCED_AT,
      });
    }),
    http.get(`${API}/dashboard/monthly-revenue/:month`, async ({ params }) => {
      const month = String(params.month);
      detailCalls.push(month);
      if (slowAnswers) await delay(400);
      if (detailForbidden)
        return HttpResponse.json({ status: 403 }, { status: 403 });
      if (failNextDetail) {
        failNextDetail = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      if (!listed.includes(month))
        return HttpResponse.json({ status: 400 }, { status: 400 });
      return HttpResponse.json(detailAnswer(month));
    }),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
  localStorage.clear();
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

/** Testing Library and `Intl` write `R$ 1,00` with a no-break space. */
const spaced = (value: string | null | undefined) =>
  value?.replace(/\s+/g, " ").trim();

const evolution = () => screen.findByRole("region", { name: "Evolução" });

/** The bars, in order: their accessible names announce month and amount. */
async function bars() {
  return within(await evolution()).findAllByRole("button", {
    name: (name) => /^\S+ de \d{4}, R\$/.test(spaced(name) ?? ""),
  });
}

/** One bar, by what it announces, e.g. "agosto de 2026, R$ 123.456,78". */
async function bar(announced: string) {
  return within(await evolution()).findByRole("button", {
    name: (name) => spaced(name) === announced,
  });
}

const AUGUST = "agosto de 2026, R$ 123.456,78";
const NOVEMBER = "novembro de 2026, R$ 90.000,00";

/** The detail of the chosen month, named by its heading. */
const detail = (title: string) => screen.findByRole("region", { name: title });

/** The body rows of a table, as their cell texts. */
function rows(table: HTMLElement) {
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => spaced(cell.textContent)),
    );
}

/** `R$ 1.234,56` as integer cents. */
const cents = (value: string | undefined) =>
  Number(value?.replace(/[^\d]/g, ""));

const chosenMonth = (router: { state: { location: { search: string } } }) =>
  new URLSearchParams(router.state.location.search).get("mes");

describe(
  "F15 / RN-08 access to the revenue evolution",
  { timeout: 15_000 },
  () => {
    it.each(["manager", "finance"] as const)(
      "shows the evolution to %s",
      async (actor) => {
        renderPortal("/painel", actor);

        expect(await evolution()).toBeInTheDocument();
        expect(
          within(await evolution()).getByRole("heading", { name: "Evolução" }),
        ).toBeInTheDocument();
      },
    );

    it.each(["seller", "admin"] as const)(
      "shows %s no monthly revenue",
      async (actor) => {
        renderPortal("/painel", actor);

        expect(
          await screen.findByText("Você não tem acesso a esta página"),
        ).toBeInTheDocument();
        expect(screen.queryByRole("region", { name: "Evolução" })).toBeNull();
        expect(monthlyCalls).toBe(0);
      },
    );

    it("shows no access when the API refuses the monthly revenue", async () => {
      monthlyForbidden = true;
      renderPortal();

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
      expect(monthlyCalls).toBeGreaterThan(0);
    });

    it("shows no access when the API refuses the detail of a month", async () => {
      detailForbidden = true;
      renderPortal();

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
      expect(detailCalls).toContain("2026-11");
    });
  },
);

describe("F15 / US-015 month-by-month evolution", { timeout: 15_000 }, () => {
  it("shows one bar per month from jan/2025 to dez/2026, in order", async () => {
    renderPortal();

    const names = (await bars()).map((button) =>
      spaced(button.getAttribute("aria-label") ?? button.textContent),
    );
    expect(names).toHaveLength(24);
    expect(names[0]).toMatch(/^janeiro de 2025, R\$/);
    expect(names[23]).toMatch(/^dezembro de 2026, R\$/);
    expect(await bar(AUGUST)).toBeInTheDocument();
  });

  it("shows a month without revenue with R$ 0,00", async () => {
    renderPortal();

    expect(await bar("março de 2025, R$ 0,00")).toBeInTheDocument();
    expect(await bar("dezembro de 2026, R$ 0,00")).toBeInTheDocument();
  });

  it("shows the last ERP synchronization in Recife time", async () => {
    renderPortal();

    expect(
      await within(await evolution()).findByText(
        "Atualizado em 07/12/2026 às 11:30",
      ),
    ).toBeInTheDocument();
  });

  it("says when the ERP was never synchronized", async () => {
    neverSynced = true;
    renderPortal();

    expect(
      await within(await evolution()).findByText("ERP ainda não sincronizado"),
    ).toBeInTheDocument();
  });

  it("does not show the source of a month", async () => {
    renderPortal();
    await bar(AUGUST);

    const section = await evolution();
    expect(within(section).queryByText(/planilha/i)).toBeNull();
    expect(within(section).queryByText(/\bERP\b(?! ainda)/)).toBeNull();
  });
});

describe("F15 / US-015 equivalent table", { timeout: 15_000 }, () => {
  it("starts hidden and opens on the semester of the chosen month", async () => {
    const { user } = renderPortal();
    await detail("Novembro de 2026");
    expect(
      screen.queryByRole("table", { name: "Faturamento mês a mês" }),
    ).toBeNull();

    const toggle = within(await evolution()).getByRole("button", {
      name: "Ver como tabela",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);

    expect(screen.getByText("2º semestre de 2026")).toBeInTheDocument();
    const lines = rows(
      screen.getByRole("table", { name: "Faturamento mês a mês" }),
    );
    expect(lines.map((line) => line[0])).toEqual([
      "jul/2026",
      "ago/2026",
      "set/2026",
      "out/2026",
      "nov/2026",
      "dez/2026",
    ]);
    expect(lines[1]).toEqual(["ago/2026", "R$ 123.456,78"]);
    expect(lines[5]).toEqual(["dez/2026", "R$ 0,00"]);
  });

  it("moves to the previous and the next semester", async () => {
    const { user } = renderPortal();
    await detail("Novembro de 2026");
    await user.click(screen.getByRole("button", { name: "Ver como tabela" }));

    await user.click(screen.getByRole("button", { name: "Semestre anterior" }));

    expect(screen.getByText("1º semestre de 2026")).toBeInTheDocument();
    const lines = rows(
      screen.getByRole("table", { name: "Faturamento mês a mês" }),
    );
    expect(lines.map((line) => line[0])).toEqual([
      "jan/2026",
      "fev/2026",
      "mar/2026",
      "abr/2026",
      "mai/2026",
      "jun/2026",
    ]);

    await user.click(screen.getByRole("button", { name: "Próximo semestre" }));

    expect(screen.getByText("2º semestre de 2026")).toBeInTheDocument();
  });

  it("offers no semester past the ends of the history", async () => {
    const { user } = renderPortal();
    await detail("Novembro de 2026");
    await user.click(screen.getByRole("button", { name: "Ver como tabela" }));

    expect(
      screen.getByRole("button", { name: "Próximo semestre" }),
    ).toBeDisabled();
    const previous = screen.getByRole("button", { name: "Semestre anterior" });
    await user.click(previous);
    await user.click(previous);
    await user.click(previous);

    expect(screen.getByText("1º semestre de 2025")).toBeInTheDocument();
    expect(previous).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Próximo semestre" }),
    ).toBeEnabled();
  });

  it("follows a month chosen on the chart while open", async () => {
    const { user } = renderPortal();
    await detail("Novembro de 2026");
    await user.click(screen.getByRole("button", { name: "Ver como tabela" }));

    await user.click(await bar("março de 2025, R$ 0,00"));

    expect(screen.getByText("1º semestre de 2025")).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Faturamento mês a mês" });
    expect(
      within(table).getByRole("button", { name: "mar/2025" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("hides the table again", async () => {
    const { user } = renderPortal();
    await bar(AUGUST);

    await user.click(screen.getByRole("button", { name: "Ver como tabela" }));
    const hide = screen.getByRole("button", { name: "Ocultar tabela" });
    expect(hide).toHaveAttribute("aria-expanded", "true");
    await user.click(hide);

    expect(
      screen.queryByRole("table", { name: "Faturamento mês a mês" }),
    ).toBeNull();
  });
});

describe("F15 / US-015 choosing a month", { timeout: 15_000 }, () => {
  it("chooses the last month with revenue by default", async () => {
    const { router } = renderPortal();

    expect(await bar(NOVEMBER)).toHaveAttribute("aria-pressed", "true");
    expect(await detail("Novembro de 2026")).toBeInTheDocument();
    expect(detailCalls).toEqual(["2026-11"]);
    expect(chosenMonth(router)).toBeNull();
  });

  it("chooses a month from its bar and keeps it in the address", async () => {
    const { router, user } = renderPortal();
    await detail("Novembro de 2026");

    await user.click(await bar(AUGUST));

    expect(await detail("Agosto de 2026")).toBeInTheDocument();
    expect(await bar(AUGUST)).toHaveAttribute("aria-pressed", "true");
    expect(await bar(NOVEMBER)).toHaveAttribute("aria-pressed", "false");
    expect(chosenMonth(router)).toBe("2026-08");
  });

  it("chooses a month from the equivalent table", async () => {
    const { router, user } = renderPortal();
    await detail("Novembro de 2026");

    await user.click(screen.getByRole("button", { name: "Ver como tabela" }));
    const table = screen.getByRole("table", { name: "Faturamento mês a mês" });
    await user.click(within(table).getByRole("button", { name: "ago/2026" }));

    expect(await detail("Agosto de 2026")).toBeInTheDocument();
    expect(
      within(table).getByRole("button", { name: "ago/2026" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(chosenMonth(router)).toBe("2026-08");
  });

  it("shows the month of the address after a reload", async () => {
    renderPortal("/painel?mes=2026-08");

    expect(await detail("Agosto de 2026")).toBeInTheDocument();
    expect(await bar(AUGUST)).toHaveAttribute("aria-pressed", "true");
    expect(detailCalls).toEqual(["2026-08"]);
  });

  it("keeps the chosen week and seller", async () => {
    const { router, user } = renderPortal(
      "/painel?semana=2026-11-30&vendedor=Carla",
    );
    await detail("Novembro de 2026");

    await user.click(await bar(AUGUST));
    await detail("Agosto de 2026");

    const params = new URLSearchParams(router.state.location.search);
    expect(params.get("semana")).toBe("2026-11-30");
    expect(params.get("vendedor")).toBe("Carla");
    expect(params.get("mes")).toBe("2026-08");
    expect(
      screen.getByText("Semana de 30/11/2026 a 06/12/2026"),
    ).toBeInTheDocument();
  });

  it.each(["2024-12", "2027-01", "2026-13", "abc"])(
    "ignores the unknown month %s in the address",
    async (month) => {
      renderPortal(`/painel?mes=${month}`);

      expect(await detail("Novembro de 2026")).toBeInTheDocument();
      expect(await bar(NOVEMBER)).toHaveAttribute("aria-pressed", "true");
      expect(detailCalls).toEqual(["2026-11"]);
    },
  );

  it("chooses no month when none has revenue", async () => {
    allZero = true;
    const { user } = renderPortal();

    const all = await bars();
    expect(all).toHaveLength(24);
    for (const button of all)
      expect(button).toHaveAttribute("aria-pressed", "false");
    expect(detailCalls).toEqual([]);

    await user.click(await bar("março de 2025, R$ 0,00"));

    const march = await detail("Março de 2025");
    expect(
      within(march).getByText("Nenhum faturamento neste mês."),
    ).toBeInTheDocument();
  });
});

describe("F15 / US-015 revenue of a month", { timeout: 15_000 }, () => {
  it("lists sellers and categories, largest first, adding up to the total", async () => {
    renderPortal("/painel?mes=2026-08");

    const august = await detail("Agosto de 2026");
    const total = within(august).getByText("Total do mês", { selector: "dt" });
    expect(spaced(total.nextElementSibling?.textContent)).toBe("R$ 123.456,78");

    const sellers = rows(
      within(august).getByRole("table", {
        name: "Faturamento do mês por vendedor",
      }),
    );
    expect(sellers).toEqual([
      ["Carla", "R$ 80.000,00"],
      ["Paty", "R$ 43.456,78"],
    ]);
    const categories = rows(
      within(august).getByRole("table", {
        name: "Faturamento do mês por categoria",
      }),
    );
    expect(categories).toEqual([
      ["Cabos e fios", "R$ 60.000,00"],
      ["Sem categoria identificada", "R$ 40.000,00"],
      ["Iluminação", "R$ 23.456,78"],
    ]);
    const sum = (lines: (string | undefined)[][]) =>
      lines.reduce((acc, line) => acc + cents(line[1]), 0);
    expect(sum(sellers)).toBe(12_345_678);
    expect(sum(categories)).toBe(12_345_678);
  });

  it("shows revenue without a category as the API names it", async () => {
    renderPortal();

    const november = await detail("Novembro de 2026");
    expect(
      rows(
        within(november).getByRole("table", {
          name: "Faturamento do mês por categoria",
        }),
      ),
    ).toEqual([["Sem categoria identificada", "R$ 90.000,00"]]);
  });

  it("says when the chosen month had no revenue", async () => {
    renderPortal("/painel?mes=2025-03");

    const march = await detail("Março de 2025");
    expect(
      within(march).getByText("Nenhum faturamento neste mês."),
    ).toBeInTheDocument();
    expect(within(march).queryByRole("table")).toBeNull();
  });
});

describe("F15 / US-015 the evolution by keyboard", { timeout: 15_000 }, () => {
  it("focuses a bar with Tab and chooses it with Enter", async () => {
    const { router, user } = renderPortal();
    const august = await bar(AUGUST);
    await detail("Novembro de 2026");

    for (let presses = 0; presses < 120; presses += 1) {
      if (document.activeElement === august) break;
      await user.tab();
    }
    expect(august).toHaveFocus();

    await user.keyboard("{Enter}");

    expect(await detail("Agosto de 2026")).toBeInTheDocument();
    expect(chosenMonth(router)).toBe("2026-08");
    expect(await bar(AUGUST)).toHaveFocus();
  });
});

describe("F15 / US-015 loading and failure", { timeout: 15_000 }, () => {
  it("shows a loading indicator for the evolution and the month", async () => {
    slowAnswers = true;
    renderPortal();

    expect(
      await screen.findByText("Carregando a evolução do faturamento…"),
    ).toBeInTheDocument();
    expect(await screen.findByText("Carregando o mês…")).toBeInTheDocument();
    expect(await detail("Novembro de 2026")).toBeInTheDocument();
  });

  it("shows the error of the evolution and keeps the week", async () => {
    failNextMonthly = true;
    const { user } = renderPortal();

    const section = await evolution();
    expect(
      await within(section).findByText(
        "Não foi possível carregar a evolução do faturamento.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Semana de 07/12/2026 a 13/12/2026"),
    ).toBeInTheDocument();

    await user.click(
      within(section).getByRole("button", { name: "Tentar de novo" }),
    );

    expect(await bar(NOVEMBER)).toBeInTheDocument();
  });

  it("shows the error of the month, keeps the bars, and retries the same month", async () => {
    failNextDetail = true;
    const { user } = renderPortal("/painel?mes=2026-08");

    const section = await evolution();
    expect(
      await within(section).findByText("Não foi possível carregar o mês."),
    ).toBeInTheDocument();
    expect(await bars()).toHaveLength(24);

    await user.click(
      within(section).getByRole("button", { name: "Tentar de novo" }),
    );

    expect(await detail("Agosto de 2026")).toBeInTheDocument();
    expect(detailCalls).toEqual(["2026-08", "2026-08"]);
  });
});

/** The amounts of the reference lines, e.g. "R$ 150 mil". */
const lineAmounts = async () =>
  within(await evolution())
    .queryAllByText(/^R\$\s[\d,]+\s(mil|mi)$/)
    .map((element) => spaced(element.textContent));

describe("F15 / US-015 value reference lines", { timeout: 15_000 }, () => {
  it("marks round amounts up to the largest month", async () => {
    renderPortal();
    await bar(AUGUST);

    // Lying bars in jsdom (no measured width): at most 3 lines.
    expect(await lineAmounts()).toEqual([
      "R$ 50 mil",
      "R$ 100 mil",
      "R$ 150 mil",
    ]);
  });

  it("shows no line without revenue", async () => {
    allZero = true;
    renderPortal();
    await bars();

    expect(await lineAmounts()).toEqual([]);
  });
});

describe(
  "F15 / US-015 bars and the motion preference",
  { timeout: 15_000 },
  () => {
    /** The animated or delayed parts of the chart. */
    const animated = async () =>
      [...(await evolution()).querySelectorAll("svg")].filter(
        (svg) =>
          /\banimate-/.test(svg.getAttribute("class") ?? "") ||
          (svg as SVGElement).style.animationDelay !== "",
      );

    it("grows the bars when motion is on", async () => {
      renderPortal();
      await bar(AUGUST);

      expect((await animated()).length).toBeGreaterThan(0);
    });

    it("shows the bars at their size at once when motion is off", async () => {
      localStorage.setItem(MOTION_STORAGE_KEY, "off");
      renderPortal();
      await bar(AUGUST);

      expect(await animated()).toEqual([]);
    });

    it.each(["on", "off"])(
      "keeps the bar height with motion %s",
      async (motion) => {
        localStorage.setItem(MOTION_STORAGE_KEY, motion);
        renderPortal();
        const august = await bar(AUGUST);

        // Lying bars in jsdom: every bar is 24 px tall (`h-6`).
        expect(august.querySelector("svg")).toHaveClass("h-6", "w-full");
      },
    );
  },
);

describe(
  "F15 / US-015 an answer outside the contract",
  { timeout: 15_000 },
  () => {
    it("shows the error instead of the bars when a month is not YYYY-MM", async () => {
      oddMonth = true;
      renderPortal();

      const section = await evolution();
      expect(
        await within(section).findByText(
          "Não foi possível carregar a evolução do faturamento.",
        ),
      ).toBeInTheDocument();
      expect(
        within(section).queryByRole("button", { name: /de \d{4}, R\$/ }),
      ).toBeNull();
    });
  },
);

// Card #45: the calendar of months. In 2026 the twelve listed months add up
// to R$ 368.456,78, an average of R$ 30.704,73: August (R$ 123.456,78) and
// November (R$ 90.000,00) are above it, every other month below.

const above = (year: string) => `Acima do faturamento médio de ${year}`;
const below = (year: string) => `Abaixo do faturamento médio de ${year}`;
const within_ = (year: string) => `Dentro do faturamento médio de ${year}`;

/** The line under the months that gives the shown year's average. */
const averageLine = (shown: string) =>
  screen.getByText((_, element) =>
    element?.tagName === "P" &&
    spaced(element.textContent)?.startsWith(
      `O faturamento médio do ano de ${shown} é de`,
    )
      ? true
      : false,
  );

/** The control that shows and hides the calendar. */
const calendarToggle = async (name = "Ver como calendário") =>
  within(await evolution()).getByRole("button", { name });

/** The months of a shown year, named by its heading. */
const calendarYear = (shown: string) =>
  screen.getByRole("group", { name: shown });

/** Accessible names without spaces: `Março R$ 0,00 …` → `MarçoR$0,00…`. */
const bare = (value: string | null | undefined) =>
  value?.replace(/\s+/g, "") ?? "";

/** A month of the shown year by its name, with or without an amount. */
const calendarMonth = (shown: string, name: string) =>
  within(calendarYear(shown)).getByRole("button", {
    name: (accessible) => new RegExp(`^${name}(R\\$|$)`).test(bare(accessible)),
  });

/** The tag of a month: its text and its tone. */
function tagOf(month: HTMLElement) {
  return toned(
    within(month).getByText(/^(Acima|Abaixo|Dentro) do faturamento médio de /),
  );
}

/** The comparison of a month with the same month of the previous year. */
function lastYearOf(month: HTMLElement) {
  return toned(
    within(month).getByText(
      (_, element) =>
        element?.tagName === "SPAN" &&
        /( vs\. |^Sem dados de |^Sem faturamento em )/.test(
          spaced(element.textContent) ?? "",
        ) &&
        !/ vs\. .* (Acima|Abaixo|Dentro) /.test(
          spaced(element.textContent) ?? "",
        ),
    ),
  );
}

/** An element's text and its tone, read from its token classes. */
function toned(element: HTMLElement) {
  const tone = /success/.test(element.className)
    ? "green"
    : /error/.test(element.className)
      ? "red"
      : /neutral|secondary/.test(element.className)
        ? "grey"
        : "none";
  return { text: spaced(element.textContent), tone };
}

const table = () =>
  screen.queryByRole("table", { name: "Faturamento mês a mês" });

/** A layout of four months per row, as from 768 px wide. */
function wideScreen() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(min-width: 768px)",
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }));
}

/** Presses Tab (or Shift+Tab) until the element has the focus. */
async function tabUntil(
  user: ReturnType<typeof userEvent.setup>,
  target: () => HTMLElement,
  shift = false,
) {
  for (let presses = 0; presses < 30; presses += 1) {
    if (document.activeElement === target()) return;
    await user.tab({ shift });
  }
}

async function openCalendar(path = "/painel") {
  const rendered = renderPortal(path);
  if (!allZero)
    await detail(listed === MONTHS ? "Novembro de 2026" : "Setembro de 2026");
  await rendered.user.click(await calendarToggle());
  return rendered;
}

describe(
  "F15 / US-015 calendar of months (card #45)",
  { timeout: 15_000 },
  () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("starts hidden and opens on the year of the chosen month", async () => {
      const { user } = renderPortal();
      await detail("Novembro de 2026");
      const control = await calendarToggle();
      expect(control).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByRole("group", { name: "2026" })).toBeNull();

      await user.click(control);

      expect(await calendarToggle("Ocultar calendário")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      const months = within(calendarYear("2026")).getAllByRole("button");
      expect(
        months.map(
          (each) => bare(each.textContent).match(/^\D+R\$[\d.]+,\d{2}/)?.[0],
        ),
      ).toEqual([
        "JaneiroR$13.000,00",
        "FevereiroR$14.000,00",
        "MarçoR$15.000,00",
        "AbrilR$16.000,00",
        "MaioR$17.000,00",
        "JunhoR$18.000,00",
        "JulhoR$19.000,00",
        "AgostoR$123.456,78",
        "SetembroR$21.000,00",
        "OutubroR$22.000,00",
        "NovembroR$90.000,00",
        "DezembroR$0,00",
      ]);
      expect(calendarMonth("2026", "Novembro")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(calendarMonth("2026", "Agosto")).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      expect(calendarMonth("2026", "Dezembro")).toBeEnabled();
    });

    it("tags each month against the year's average and shows it", async () => {
      await openCalendar();

      expect(tagOf(calendarMonth("2026", "Agosto"))).toEqual({
        text: above("2026"),
        tone: "green",
      });
      expect(tagOf(calendarMonth("2026", "Novembro"))).toEqual({
        text: above("2026"),
        tone: "green",
      });
      expect(tagOf(calendarMonth("2026", "Fevereiro"))).toEqual({
        text: below("2026"),
        tone: "red",
      });
      expect(tagOf(calendarMonth("2026", "Dezembro"))).toEqual({
        text: below("2026"),
        tone: "red",
      });

      // Below the months, inside the calendar's panel.
      const line = averageLine("2026");
      expect(spaced(line.textContent)).toBe(
        "O faturamento médio do ano de 2026 é de R$ 30.704,73",
      );
      const panel = document.getElementById(
        (await calendarToggle("Ocultar calendário")).getAttribute(
          "aria-controls",
        ) ?? "",
      );
      expect(panel?.contains(line)).toBe(true);
      expect(
        calendarYear("2026").compareDocumentPosition(line) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("compares each month with the same month of the previous year", async () => {
      const { user } = await openCalendar();

      expect(lastYearOf(calendarMonth("2026", "Agosto"))).toEqual({
        text: "+1.443,2% vs. ago/2025",
        tone: "green",
      });
      expect(lastYearOf(calendarMonth("2026", "Novembro"))).toEqual({
        text: "+718,2% vs. nov/2025",
        tone: "green",
      });
      expect(lastYearOf(calendarMonth("2026", "Dezembro"))).toEqual({
        text: "-100,0% vs. dez/2025 (parcial)",
        tone: "red",
      });
      expect(lastYearOf(calendarMonth("2026", "Março"))).toEqual({
        text: "Sem faturamento em mar/2025",
        tone: "grey",
      });

      await user.click(screen.getByRole("button", { name: "Ano anterior" }));

      expect(lastYearOf(calendarMonth("2025", "Janeiro"))).toEqual({
        text: "Sem dados de 2024",
        tone: "grey",
      });
      expect(lastYearOf(calendarMonth("2025", "Dezembro"))).toEqual({
        text: "Sem dados de 2024",
        tone: "grey",
      });
    });

    it("names the shown year in the tags and the average", async () => {
      const { user } = await openCalendar();

      await user.click(screen.getByRole("button", { name: "Ano anterior" }));

      // 2025: 100.000 + … + 1.200.000 cents, March at 0, over 12 months.
      expect(tagOf(calendarMonth("2025", "Dezembro"))).toEqual({
        text: above("2025"),
        tone: "green",
      });
      expect(tagOf(calendarMonth("2025", "Janeiro"))).toEqual({
        text: below("2025"),
        tone: "red",
      });
      expect(spaced(averageLine("2025").textContent)).toBe(
        "O faturamento médio do ano de 2025 é de R$ 6.250,00",
      );
      expect(screen.queryByText(/faturamento médio do ano de 2026/)).toBeNull();
    });

    it("shows a year with a single listed month, within its average", async () => {
      listed = EARLY_MONTHS;
      const { user } = await openCalendar();
      const previous = screen.getByRole("button", { name: "Ano anterior" });
      await user.click(previous);
      await user.click(previous);

      expect(calendarYear("2024")).toBeInTheDocument();
      expect(previous).toHaveAttribute("aria-disabled", "true");
      const december = calendarMonth("2024", "Dezembro");
      expect(december).toBeEnabled();
      expect(december).toHaveTextContent("R$ 0,00");
      expect(tagOf(december)).toEqual({ text: within_("2024"), tone: "grey" });
      expect(spaced(averageLine("2024").textContent)).toBe(
        "O faturamento médio do ano de 2024 é de R$ 0,00",
      );
      for (const name of [
        "Janeiro",
        "Fevereiro",
        "Março",
        "Abril",
        "Maio",
        "Junho",
        "Julho",
        "Agosto",
        "Setembro",
        "Outubro",
        "Novembro",
      ]) {
        expect(calendarMonth("2024", name)).toBeDisabled();
        expect(bare(calendarMonth("2024", name).textContent)).toBe(name);
      }
    });

    it("opens on the last year with no month marked when none is chosen", async () => {
      allZero = true;
      const { user } = renderPortal();
      await bar("dezembro de 2026, R$ 0,00");

      await user.click(await calendarToggle());

      expect(calendarYear("2026")).toBeInTheDocument();
      expect(
        within(calendarYear("2026"))
          .getAllByRole("button")
          .filter((each) => each.getAttribute("aria-pressed") === "true"),
      ).toEqual([]);
      expect(calendarMonth("2026", "Dezembro")).toHaveFocus();
    });

    it("moves between the years and stops at the ends", async () => {
      const { user } = await openCalendar();
      const next = screen.getByRole("button", { name: "Próximo ano" });
      expect(next).toHaveAttribute("aria-disabled", "true");
      await user.click(next);
      expect(calendarYear("2026")).toBeInTheDocument();

      const previous = screen.getByRole("button", { name: "Ano anterior" });
      await user.click(previous);

      expect(calendarYear("2025")).toBeInTheDocument();
      expect(screen.queryByRole("group", { name: "2026" })).toBeNull();
      expect(previous).toHaveAttribute("aria-disabled", "true");
      await user.click(previous);
      expect(calendarYear("2025")).toBeInTheDocument();
      expect(bare(calendarMonth("2025", "Março").textContent)).toMatch(
        /^MarçoR\$0,00/,
      );

      await user.click(screen.getByRole("button", { name: "Próximo ano" }));

      expect(calendarYear("2026")).toBeInTheDocument();
    });

    it("shows the months after the history unavailable", async () => {
      listed = EARLY_MONTHS;
      const { router, user } = await openCalendar();

      for (const name of ["Outubro", "Novembro", "Dezembro"]) {
        expect(calendarMonth("2026", name)).toBeDisabled();
        expect(bare(calendarMonth("2026", name).textContent)).toBe(name);
      }
      expect(calendarMonth("2026", "Setembro")).toBeEnabled();
      await user.click(calendarMonth("2026", "Outubro"));
      expect(chosenMonth(router)).toBeNull();
    });

    it("keeps one panel open at a time", async () => {
      const { user } = renderPortal();
      await detail("Novembro de 2026");
      await user.click(screen.getByRole("button", { name: "Ver como tabela" }));
      expect(table()).not.toBeNull();

      await user.click(await calendarToggle());

      expect(calendarYear("2026")).toBeInTheDocument();
      expect(table()).toBeNull();
      expect(
        screen.getByRole("button", { name: "Ver como tabela" }),
      ).toHaveAttribute("aria-expanded", "false");

      await user.click(screen.getByRole("button", { name: "Ver como tabela" }));

      expect(table()).not.toBeNull();
      expect(screen.queryByRole("group", { name: "2026" })).toBeNull();
      expect(await calendarToggle()).toHaveAttribute("aria-expanded", "false");
    });

    it("chooses a picked month and stays open on it", async () => {
      const { router, user } = await openCalendar();
      await user.click(screen.getByRole("button", { name: "Ano anterior" }));

      await user.click(calendarMonth("2025", "Março"));

      expect(await detail("Março de 2025")).toBeInTheDocument();
      expect(chosenMonth(router)).toBe("2025-03");
      expect(await bar("março de 2025, R$ 0,00")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(calendarYear("2025")).toBeInTheDocument();
      expect(calendarMonth("2025", "Março")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(calendarMonth("2025", "Março")).toHaveFocus();
      expect(await calendarToggle("Ocultar calendário")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    });

    it("keeps the week and the seller when a month is picked", async () => {
      const { router, user } = await openCalendar(
        "/painel?semana=2026-11-30&vendedor=Carla",
      );

      await user.click(calendarMonth("2026", "Agosto"));

      expect(await detail("Agosto de 2026")).toBeInTheDocument();
      const search = new URLSearchParams(router.state.location.search);
      expect(search.get("mes")).toBe("2026-08");
      expect(search.get("semana")).toBe("2026-11-30");
      expect(search.get("vendedor")).toBe("Carla");
    });

    it("follows a month chosen on a bar to its year", async () => {
      const { router, user } = await openCalendar();
      await user.click(screen.getByRole("button", { name: "Ano anterior" }));
      expect(calendarYear("2025")).toBeInTheDocument();

      await user.click(await bar(AUGUST));

      expect(await detail("Agosto de 2026")).toBeInTheDocument();
      expect(chosenMonth(router)).toBe("2026-08");
      expect(calendarYear("2026")).toBeInTheDocument();
      expect(calendarMonth("2026", "Agosto")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it("hides the calendar again", async () => {
      const { user } = await openCalendar();

      await user.click(await calendarToggle("Ocultar calendário"));

      expect(screen.queryByRole("group", { name: "2026" })).toBeNull();
      expect(await calendarToggle()).toHaveAttribute("aria-expanded", "false");
    });

    it("offers no calendar when the API lists no month", async () => {
      listed = [];
      renderPortal();
      expect(await screen.findByText("Ver como tabela")).toBeInTheDocument();

      expect(
        within(await evolution()).queryByRole("button", {
          name: "Ver como calendário",
        }),
      ).toBeNull();
    });
  },
);

describe(
  "F15 / US-015 the calendar by keyboard (card #45)",
  { timeout: 15_000 },
  () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    /** Opens the calendar with the keyboard, from its control. */
    async function openByKeyboard() {
      const rendered = renderPortal();
      await detail(listed === MONTHS ? "Novembro de 2026" : "Setembro de 2026");
      (await calendarToggle()).focus();
      await rendered.user.keyboard("{Enter}");
      return rendered;
    }

    it("focuses the chosen month on opening, as the only Tab stop", async () => {
      await openByKeyboard();

      expect(calendarMonth("2026", "Novembro")).toHaveFocus();
      const stops = within(calendarYear("2026"))
        .getAllByRole("button")
        .filter((each) => each.tabIndex === 0);
      expect(stops).toEqual([calendarMonth("2026", "Novembro")]);
    });

    it("moves a row of four with the arrows on a wide screen", async () => {
      wideScreen();
      const { router, user } = await openByKeyboard();

      await user.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(calendarMonth("2026", "Setembro")).toHaveFocus();
      await user.keyboard("{ArrowUp}");
      expect(calendarMonth("2026", "Maio")).toHaveFocus();
      await user.keyboard("{ArrowDown}{Enter}");

      const september = await detail("Setembro de 2026");
      expect(within(september).getAllByRole("table")).toHaveLength(2);
      expect(chosenMonth(router)).toBe("2026-09");
      expect(calendarMonth("2026", "Setembro")).toHaveFocus();
    });

    it("moves a row of two with the arrows on a phone", async () => {
      const { user } = await openByKeyboard();

      await user.keyboard("{ArrowUp}");
      expect(calendarMonth("2026", "Setembro")).toHaveFocus();
      await user.keyboard("{ArrowDown}{ArrowDown}");
      expect(calendarMonth("2026", "Novembro")).toHaveFocus();
    });

    it("stops at the edges of the year", async () => {
      const { user } = await openByKeyboard();

      await user.keyboard("{ArrowRight}");
      expect(calendarMonth("2026", "Dezembro")).toHaveFocus();
      await user.keyboard("{ArrowRight}{ArrowDown}");
      expect(calendarMonth("2026", "Dezembro")).toHaveFocus();
      expect(calendarYear("2026")).toBeInTheDocument();

      await user.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}");
      expect(calendarMonth("2026", "Fevereiro")).toHaveFocus();
      await user.keyboard("{ArrowUp}{ArrowLeft}{ArrowLeft}");
      expect(calendarMonth("2026", "Janeiro")).toHaveFocus();
    });

    it("skips the unavailable months", async () => {
      listed = EARLY_MONTHS;
      const { user } = await openByKeyboard();

      expect(calendarMonth("2026", "Setembro")).toHaveFocus();
      await user.keyboard("{ArrowRight}{ArrowDown}");
      expect(calendarMonth("2026", "Setembro")).toHaveFocus();
    });

    it("reaches the year with Shift+Tab and picks a month there", async () => {
      const { router, user } = await openByKeyboard();
      const previous = () =>
        screen.getByRole("button", { name: "Ano anterior" });

      await tabUntil(user, previous, true);
      expect(previous()).toHaveFocus();
      await user.keyboard("{Enter}");
      expect(calendarYear("2025")).toBeInTheDocument();
      expect(previous()).toHaveFocus();

      const december = () => calendarMonth("2025", "Dezembro");
      await tabUntil(user, december);
      expect(december()).toHaveFocus();
      await user.keyboard(
        // Two months per row: four rows up to Abril, then left to Março.
        "{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowLeft}{Enter}",
      );

      expect(await detail("Março de 2025")).toBeInTheDocument();
      expect(chosenMonth(router)).toBe("2025-03");
    });

    it("closes with Escape without choosing", async () => {
      const { router, user } = await openByKeyboard();

      await user.keyboard("{ArrowLeft}{Escape}");

      expect(screen.queryByRole("group", { name: "2026" })).toBeNull();
      expect(await calendarToggle()).toHaveFocus();
      expect(chosenMonth(router)).toBeNull();
      expect(await detail("Novembro de 2026")).toBeInTheDocument();
    });
  },
);
