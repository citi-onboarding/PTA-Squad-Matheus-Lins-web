import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// MR2-09: every existing screen in v2 at 390, 768 and 1280 px, without
// horizontal page scrolling or axe violations. The e2e server serves only the
// built portal, so the API is answered here with fictional data in the backend
// contracts. The route error page is covered by the unit tests: a real browser
// cannot reach it without breaking a screen on purpose.
const TOKEN = "e2e-session-token";
const seller = {
  id: 1,
  name: "Patrícia Lins",
  email: "patricia.lins@distrilux.test",
  role: "SELLER",
};
const manager = {
  id: 2,
  name: "Fernanda Cavalcanti",
  email: "fernanda.cavalcanti@distrilux.test",
  role: "MANAGER",
};
const synced = {
  lastSuccessAt: "2026-12-02T15:00:00.000Z",
  lastAttemptAt: "2026-12-02T15:00:00.000Z",
  lastResult: "SUCCESS",
};
const customer = {
  code: "C0016",
  legalName: "Instaladora Garanhuns Comércio de Materiais Elétricos Ltda",
  cnpj: "46042350000111",
  city: "Garanhuns",
  state: "PE",
  sellerCode: "Patrícia Lins",
  status: "ACTIVE",
  availableLimitCents: 250_000,
};
const record = {
  ...customer,
  segment: "Instaladora",
  registeredAt: "2021-12-20T03:00:00.000Z",
  creditLimitCents: 1_000_000,
  openAmountCents: 500_000,
  overdueAmountCents: 0,
  lastUpdatedAt: "2026-11-30T17:00:00.000Z",
  overdueReceivables: [],
  churnRisk: null,
};
const item = {
  productCode: "P0101",
  description: "Cabo flexível 2,5 mm",
  unit: "RL",
  quantity: 3,
  unitPriceCents: 18_990,
  subtotalCents: 56_970,
};
const summary = {
  id: 8,
  customerCode: "C0016",
  customerName: customer.legalName,
  createdAt: "2026-12-02T13:00:00.000Z",
  totalCents: 56_970,
  status: "CREDIT_BLOCKED",
  erpOrderNumber: null,
  source: "PORTAL",
  createdBy: { id: 1, name: "Patrícia Lins" },
};
const draft = {
  id: 42,
  customerCode: "C0016",
  status: "DRAFT",
  items: [item],
  totalCents: 56_970,
  availableLimitCents: 250_000,
  excessCents: 0,
  updatedAt: "2026-12-02T15:08:00.000Z",
  canEdit: true,
};

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, accept",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
};

async function answer(route: Route, status: number, body?: unknown) {
  await route.fulfill({
    status,
    headers: { ...cors, "content-type": "application/json" },
    body: body === undefined ? "" : JSON.stringify(body),
  });
}

async function simulateApi(page: Page, user: typeof seller | typeof manager) {
  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(
    /localhost:3001\/(auth|sync|customers|orders|products|dashboard|contract-notices)/,
    async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return answer(route, 204);
      if (request.headers()["authorization"] !== `Bearer ${TOKEN}`)
        return answer(route, 401, { status: 401 });
      const path = new URL(request.url()).pathname;
      if (path === "/auth/me") return answer(route, 200, user);
      if (path === "/sync/status")
        return answer(route, 200, {
          customers: synced,
          products: synced,
          receivables: synced,
        });
      if (path === "/customers")
        return answer(route, 200, { items: [customer] });
      if (path === "/customers/C0016") return answer(route, 200, record);
      if (path === "/orders") return answer(route, 200, { items: [summary] });
      if (path === "/orders/8")
        return answer(route, 200, {
          ...summary,
          items: [item],
          availableLimitCents: 250_000,
          excessCents: 0,
          updatedAt: "2026-12-02T13:05:00.000Z",
          canEdit: false,
        });
      if (path === "/orders/8/history")
        return answer(route, 200, {
          items: [
            {
              from: null,
              to: "DRAFT",
              at: "2026-12-02T13:00:00.000Z",
              user: { id: 1, name: "Patrícia Lins" },
              note: null,
            },
          ],
        });
      if (path === "/orders/42") return answer(route, 200, draft);
      if (path === "/products") return answer(route, 200, { items: [] });
      if (path === "/dashboard/weekly-revenue")
        return answer(route, 200, {
          weekStart: "2026-11-30",
          weekEnd: "2026-12-06",
          totalCents: 1_000_000,
          previousTotalCents: 800_000,
          variationCents: 200_000,
          variationPercent: 25,
          bySeller: [
            { sellerCode: "Paty", sellerName: "Paty", totalCents: 1_000_000 },
          ],
          byState: [{ state: "PE", totalCents: 1_000_000 }],
          lastSyncAt: "2026-12-02T13:00:00.000Z",
        });
      if (path === "/dashboard/monthly-revenue")
        return answer(route, 200, {
          months: [
            { month: "2026-11", totalCents: 1_000_000, source: "ERP" },
            { month: "2026-12", totalCents: 0, source: "ERP" },
          ],
          lastSyncAt: "2026-12-02T13:00:00.000Z",
        });
      if (path === "/dashboard/monthly-revenue/2026-11")
        return answer(route, 200, {
          month: "2026-11",
          totalCents: 1_000_000,
          bySeller: [
            { sellerCode: "Paty", sellerName: "Paty", totalCents: 1_000_000 },
          ],
          byCategory: [
            { category: "Sem categoria identificada", totalCents: 1_000_000 },
          ],
        });
      if (path === "/dashboard/overdue-customers")
        return answer(route, 200, [
          {
            code: "C0016",
            legalName: "Instaladora Garanhuns Ltda",
            sellerCode: "Paty",
            sellerName: "Paty",
            overdueCents: 125_000,
            maxDaysLate: 12,
            overdueCount: 1,
          },
        ]);
      return answer(route, 404, { status: 404 });
    },
  );
}

const screens = [
  { name: "customer search", path: "/clientes", user: seller },
  { name: "customer record", path: "/clientes/C0016", user: seller },
  { name: "new order", path: "/pedidos/novo", user: seller },
  { name: "order draft", path: "/pedidos/42", user: seller },
  { name: "my orders", path: "/pedidos", user: seller },
  { name: "order detail", path: "/pedidos/8/detalhes", user: seller },
  {
    name: "dashboard",
    path: "/painel",
    user: manager,
    ready: "Faturamento da semana",
  },
  { name: "not found", path: "/pagina-que-nao-existe", user: seller },
  { name: "design system", path: "/design-system", user: seller },
] as const;

for (const screen of screens)
  for (const width of [390, 768, 1280])
    test(`MR2-09 shows ${screen.name} at ${width} px without horizontal scrolling or axe violations`, async ({
      page,
    }) => {
      await simulateApi(page, screen.user);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(screen.path);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // A screen with data is checked loaded, not in its error state.
      if ("ready" in screen)
        await expect(page.getByText(screen.ready)).toBeVisible();
      await page.waitForLoadState("networkidle");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
      ).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations).toEqual([]);
    });
