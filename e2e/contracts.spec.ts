import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// The e2e server serves only the built portal, so the API is answered here
// with the backend contracts (auth, sync status, contracts). Fictional data.
const TOKEN = "e2e-session-token";
const manager = {
  id: 3,
  name: "Fernanda Cavalcanti",
  email: "fernanda@distrilux.test",
  role: "MANAGER",
};
const contract = (
  id: number,
  number: string,
  customerCode: string,
  customerName: string,
  endDate: string,
  noticeDeadline: string,
  status: string,
) => ({
  id,
  number,
  customerCode,
  customerName,
  startDate: "2025-11-01",
  endDate,
  noticeDays: 30,
  noticeDeadline,
  status,
  autoRenewal: false,
  paymentTermDays: [30, 60],
  minimumMonthlyVolumeCents: 5_000_000,
  hasAmendment: false,
  documentId: null,
  createdBy: { id: 3, name: "Fernanda Cavalcanti" },
  createdAt: "2026-12-03T15:00:00.000Z",
});
const contracts = [
  contract(
    1,
    "CF-E2E-001",
    "CLI-E2E-A",
    "Eletro Fictícia Agreste Ltda",
    "2026-10-31",
    "2026-10-01",
    "EXPIRED",
  ),
  contract(
    2,
    "CF-E2E-002",
    "CLI-E2E-B",
    "Construtora Fictícia Litoral S.A.",
    "2026-12-09",
    "2026-11-24",
    "NOTICE_OVERDUE",
  ),
  contract(
    3,
    "CF-E2E-003",
    "CLI-E2E-C",
    "Instaladora Fictícia Sertão Ltda",
    "2027-01-14",
    "2026-12-15",
    "NOTICE_DUE",
  ),
  contract(
    4,
    "CF-E2E-004",
    "CLI-E2E-A",
    "Eletro Fictícia Agreste Ltda",
    "2027-05-15",
    "2027-04-15",
    "ON_TIME",
  ),
];
const synced = {
  lastSuccessAt: "2026-12-03T15:00:00.000Z",
  lastAttemptAt: "2026-12-03T15:00:00.000Z",
  lastResult: "SUCCESS",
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

async function simulateApi(page: Page) {
  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(
    /localhost:3001\/(auth|sync|contracts|contract-notices)/,
    async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return answer(route, 204);
      const url = new URL(request.url());
      if (request.headers()["authorization"] !== `Bearer ${TOKEN}`)
        return answer(route, 401, { status: 401 });
      if (url.pathname === "/auth/me") return answer(route, 200, manager);
      if (url.pathname === "/sync/status")
        return answer(route, 200, {
          customers: synced,
          products: synced,
          receivables: synced,
        });
      if (url.pathname === "/contracts") {
        const status = url.searchParams.get("status");
        return answer(route, 200, {
          items: contracts.filter(
            (item) => status === null || item.status === status,
          ),
        });
      }
      return answer(route, 404, { status: 404 });
    },
  );
}

async function expectAccessible(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(result.violations).toEqual([]);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

for (const viewport of [
  { name: "390 px", width: 390, height: 844 },
  // The table replaces the cards from 1024 px: at 768 px five columns do not
  // fit beside the v2 portal menu (midnight-radiance-2-base).
  { name: "768 px", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`F21 / US-021 contracts at ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("lists contracts with their state and filters by keyboard without accessibility violations", async ({
      page,
    }) => {
      await simulateApi(page);
      await page.goto("/contratos");

      await expect(
        page.getByRole("heading", { name: "Contratos", level: 1 }),
      ).toBeVisible();
      // The records only: "Vencido" is also an option of the state filter.
      const records = page.getByLabel("Contratos", { exact: true });
      await expect(
        page.getByRole(viewport.width >= 1024 ? "table" : "list", {
          name: "Contratos",
        }),
      ).toBeVisible();
      for (const text of [
        "Vencido",
        "Prazo de aviso vencido",
        "Avisar até 15/12/2026",
        "Em dia",
      ])
        await expect(records.getByText(text, { exact: true })).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      const state = page.getByRole("combobox", { name: "Situação" });
      await state.focus();
      await state.selectOption("NOTICE_DUE");
      await expect(page).toHaveURL(/situacao=NOTICE_DUE/);
      await expect(records.getByText("CF-E2E-003")).toBeVisible();
      await expect(records.getByText("CF-E2E-001")).toHaveCount(0);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    });
  });
}
