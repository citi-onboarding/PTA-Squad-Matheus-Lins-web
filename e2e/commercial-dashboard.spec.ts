import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page, Route } from "@playwright/test";

// F13 / F14 (US-013, US-014, task #23) in a real browser: the commercial
// dashboard at 390, 768, and 1280 px and by keyboard. The e2e server serves
// only the built portal, so the API is answered here with the contract of
// task #22. Fictional data. "Today" is Monday 2026-12-07 in Recife.
const TOKEN = "e2e-session-token";
const NOW = new Date("2026-12-07T15:00:00.000Z");
const manager = {
  id: 3,
  name: "Marina Fictícia",
  email: "marina@distrilux.test",
  role: "MANAGER",
};
const synced = {
  lastSuccessAt: "2026-12-07T14:30:00.000Z",
  lastAttemptAt: "2026-12-07T14:30:00.000Z",
  lastResult: "SUCCESS",
};
const seller = (name: string, totalCents: number) => ({
  sellerCode: name,
  sellerName: name,
  totalCents,
});
const weeks: Record<string, unknown> = {
  "2026-12-07": {
    weekStart: "2026-12-07",
    weekEnd: "2026-12-13",
    totalCents: 1_250_000,
    previousTotalCents: 1_000_000,
    variationCents: 250_000,
    variationPercent: 25,
    bySeller: [seller("Carla Fictícia", 700_000), seller("Paty", 550_000)],
    byState: [
      { state: "PE", totalCents: 900_000 },
      { state: "PB", totalCents: 350_000 },
    ],
    lastSyncAt: "2026-12-07T14:30:00.000Z",
  },
  "2026-11-30": {
    weekStart: "2026-11-30",
    weekEnd: "2026-12-06",
    totalCents: 1_000_000,
    previousTotalCents: 0,
    variationCents: 1_000_000,
    variationPercent: null,
    bySeller: [seller("Paty", 600_000), seller("Carla Fictícia", 400_000)],
    byState: [{ state: "RN", totalCents: 1_000_000 }],
    lastSyncAt: "2026-12-07T14:30:00.000Z",
  },
};
const overdue = [
  {
    code: "C0021",
    legalName: "Construtora Alfa Fictícia Ltda",
    sellerCode: "Carla Fictícia",
    sellerName: "Carla Fictícia",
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
];
const customerRecord = {
  code: "C0021",
  legalName: "Construtora Alfa Fictícia Ltda",
  cnpj: "46042350000111",
  city: "Recife",
  state: "PE",
  sellerCode: "Carla Fictícia",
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
// F15 (US-015): the contract of backend PR #36. 2025-01 to 2026-12 by default;
// December 2026 has no revenue, so November 2026 is chosen. A 25th month
// (2027-01) stands for the history of January 2027.
const MONTHS = Array.from({ length: 25 }, (_, index) => {
  const year = 2025 + Math.floor(index / 12);
  return `${year}-${String((index % 12) + 1).padStart(2, "0")}`;
});
const monthTotal = (month: string) =>
  month === "2026-12" ? 0 : (MONTHS.indexOf(month) + 1) * 1_000_000;
const monthDetail = (month: string) => {
  const totalCents = monthTotal(month);
  return totalCents === 0
    ? { month, totalCents, bySeller: [], byCategory: [] }
    : {
        month,
        totalCents,
        bySeller: [
          seller("Carla Fictícia", totalCents - 100_000),
          seller("Paty", 100_000),
        ],
        byCategory: [
          { category: "Sem categoria identificada", totalCents: totalCents },
        ],
      };
};
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, accept",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};

async function answer(route: Route, status: number, body?: unknown) {
  await route.fulfill({
    status,
    headers: { ...cors, "content-type": "application/json" },
    body: body === undefined ? "" : JSON.stringify(body),
  });
}

function mondayOf(day: string): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

async function simulateApi(page: Page, monthCount = 24) {
  await page.clock.setFixedTime(NOW);
  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(/localhost:3001\//, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") return answer(route, 204);
    const url = new URL(request.url());
    if (url.pathname === "/auth/me") return answer(route, 200, manager);
    if (url.pathname === "/sync/status")
      return answer(route, 200, {
        customers: synced,
        products: synced,
        receivables: synced,
      });
    if (url.pathname === "/dashboard/weekly-revenue")
      return answer(
        route,
        200,
        weeks[mondayOf(url.searchParams.get("week") ?? "2026-12-07")],
      );
    if (url.pathname === "/dashboard/overdue-customers") {
      const sellerCode = url.searchParams.get("sellerCode");
      return answer(
        route,
        200,
        overdue.filter((item) => !sellerCode || item.sellerCode === sellerCode),
      );
    }
    if (url.pathname === "/dashboard/monthly-revenue")
      return answer(route, 200, {
        months: MONTHS.slice(0, monthCount).map((month) => ({
          month,
          totalCents: monthTotal(month),
          source: month >= "2026-10" ? "ERP" : "SPREADSHEET",
        })),
        lastSyncAt: "2026-12-07T14:30:00.000Z",
      });
    if (url.pathname.startsWith("/dashboard/monthly-revenue/"))
      return answer(route, 200, monthDetail(url.pathname.split("/").pop()!));
    if (url.pathname === "/customers/C0021")
      return answer(route, 200, customerRecord);
    return answer(route, 404, { status: 404 });
  });
}

/** Presses Tab until the control has the focus, as a keyboard user would. */
async function tabTo(page: Page, control: Locator) {
  for (let presses = 0; presses < 60; presses += 1) {
    if (await control.evaluate((element) => element === document.activeElement))
      return;
    await page.keyboard.press("Tab");
  }
  throw new Error("The control was not reached with Tab");
}

const axe = (page: Page) =>
  new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

for (const width of [390, 768, 1280]) {
  test(`F13 shows the dashboard at ${width} px without horizontal scrolling or axe violations`, async ({
    page,
  }) => {
    await simulateApi(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/painel");

    await expect(
      page.getByText("Semana de 07/12/2026 a 13/12/2026"),
    ).toBeVisible();
    // A table on a wide screen, a card on a phone: one of them is visible.
    await expect(
      page
        .getByRole("link", { name: "Construtora Alfa Fictícia Ltda" })
        .filter({ visible: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    expect((await axe(page)).violations).toEqual([]);
  });
}

test("F13 keeps the note without a percentage on one line", async ({
  page,
}) => {
  await simulateApi(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/painel?semana=2026-11-30");

  const value = page.locator("dt", { hasText: "Variação" }).locator("+ dd");
  await expect(value).toHaveText("Sem base para %");
  const lines = await value.evaluate(
    (element) =>
      element.getBoundingClientRect().height /
      Number.parseFloat(getComputedStyle(element).lineHeight),
  );
  expect(lines).toBeLessThan(1.5);
});

test("F13 changes the week, filters by seller, and opens a customer by keyboard", async ({
  page,
}) => {
  await simulateApi(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/painel");
  await expect(
    page.getByText("Semana de 07/12/2026 a 13/12/2026"),
  ).toBeVisible();

  const previous = page.getByRole("button", { name: "Semana anterior" });
  await tabTo(page, previous);
  await page.keyboard.press("Enter");
  await expect(
    page.getByText("Semana de 30/11/2026 a 06/12/2026"),
  ).toBeVisible();
  await expect(previous).toBeFocused();

  // The field reads dd/mm/yyyy whatever the browser's language (this browser
  // is en-US): the chosen day shows as 30/11/2026, and typing 07122026 is
  // 7 December. No week is asked while the date is still being typed.
  const weeksAsked: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/dashboard/weekly-revenue")
      weeksAsked.push(url.searchParams.get("week") ?? "");
  });
  const dateField = page.getByLabel("Escolher semana");
  await expect(dateField).toHaveValue("30/11/2026");
  await tabTo(page, dateField);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("07122026");
  await expect(
    page.getByText("Semana de 07/12/2026 a 13/12/2026"),
  ).toBeVisible();
  await expect(dateField).toBeFocused();
  await expect(dateField).toHaveValue("07/12/2026");
  expect(weeksAsked.filter((week) => week !== "2026-12-07")).toEqual([]);

  const sellerFilter = page.getByRole("combobox", { name: "Vendedor" });
  await tabTo(page, sellerFilter);
  await page.keyboard.press("ArrowDown");
  await expect(sellerFilter).toHaveValue("Carla Fictícia");
  const table = page.getByRole("table", { name: "Clientes em atraso" });
  await expect(table.getByText("Instaladora Beta Fictícia Ltda")).toBeHidden();

  await tabTo(
    page,
    table.getByRole("link", { name: "Construtora Alfa Fictícia Ltda" }),
  );
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/clientes\/C0021$/);
  await expect(
    page.getByRole("heading", { name: "Títulos vencidos" }),
  ).toBeVisible();
});

/** The bars of "Evolução": each announces its month and amount. */
const monthBars = (page: Page) =>
  page
    .getByRole("region", { name: "Evolução" })
    .getByRole("button", { name: /^\S+ de \d{4}, R\$/ });

for (const width of [390, 768, 1024, 1280]) {
  test(`F15 shows the evolution, its table, and a month at ${width} px without horizontal scrolling or axe violations`, async ({
    page,
  }) => {
    await simulateApi(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/painel");

    const bars = monthBars(page);
    await expect(bars).toHaveCount(24);
    // Every bar is a 24 × 24 px target inside the page width (WCAG 2.2 AA);
    // below 1024 px each month is a horizontal bar in its own row (design D3).
    for (const bar of await bars.all()) {
      const box = await bar.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(24);
      expect(box?.height).toBeGreaterThanOrEqual(24);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
      // Standing at 1280 px, where 24 bars of 28 px fit; lying below.
      if (width < 1280)
        expect(box?.width ?? 0).toBeGreaterThan(box?.height ?? 0);
      else expect(box?.height ?? 0).toBeGreaterThan(box?.width ?? 0);
    }
    const evolution = page.getByRole("region", { name: "Evolução" });
    if (width < 1280) {
      await expect(evolution.getByText("jan/2025")).toBeVisible();
      await expect(evolution.getByText("dez/2026")).toBeVisible();
    }
    // Reference lines (design D9): the largest month is R$ 230 mil, so three
    // lines up to R$ 300 mil on lying bars, five up to R$ 250 mil standing.
    for (const amount of width < 1280
      ? ["R$ 100 mil", "R$ 200 mil", "R$ 300 mil"]
      : ["R$ 50 mil", "R$ 150 mil", "R$ 250 mil"])
      await expect(evolution.getByText(amount, { exact: true })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Novembro de 2026" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Ver como tabela" }).click();
    await expect(page.getByText("2º semestre de 2026")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Semestre anterior" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "ago/2026" }).filter({ visible: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "jun/2026" }).filter({ visible: true }),
    ).toHaveCount(0);

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    expect((await axe(page)).violations).toEqual([]);
  });
}

test("F15 focuses a month's bar and chooses it by keyboard", async ({
  page,
}) => {
  await simulateApi(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/painel");
  await expect(monthBars(page)).toHaveCount(24);

  const august = page.getByRole("button", {
    name: "agosto de 2026, R$ 200.000,00",
  });
  await tabTo(page, august);
  await page.keyboard.press("Enter");

  await expect(
    page.getByRole("region", { name: "Agosto de 2026" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/[?&]mes=2026-08(&|$)/);
  await expect(august).toBeFocused();
});

test("F15 lays 25 months down at 1024 px, each bar a 24 × 24 px target", async ({
  page,
}) => {
  await simulateApi(page, 25);
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto("/painel");

  const bars = monthBars(page);
  await expect(bars).toHaveCount(25);
  for (const bar of await bars.all()) {
    const box = await bar.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(24);
    expect(box?.height).toBeGreaterThanOrEqual(24);
    expect(box?.width ?? 0).toBeGreaterThan(box?.height ?? 0);
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(1024);
  expect((await axe(page)).violations).toEqual([]);
});
