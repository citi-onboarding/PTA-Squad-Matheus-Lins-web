import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page, Route } from "@playwright/test";

// The e2e server serves only the built portal, so the API is answered here
// with the backend contracts (auth, sync status, customers, churn risks) the
// seller's home screen reads (F28).
const TOKEN = "e2e-session-token";
const seller = {
  id: 1,
  name: "Patrícia Lins",
  email: "patricia.lins@distrilux.test",
  role: "SELLER",
};
const synced = {
  lastSuccessAt: "2026-12-06T15:00:00.000Z",
  lastAttemptAt: "2026-12-06T15:00:00.000Z",
  lastResult: "SUCCESS",
};

/**
 * Seven fictional high-risk customers. Short and long names mixed, so the
 * badge position is checked against names of every length; long names and
 * reasons stress 390 px.
 */
const names = [
  "Materiais Guararapes Ltda",
  "Construtora Aracati Ltda",
  "Distribuidora Casa Forte Comércio de Materiais Elétricos EIRELI",
  "Eletro Sul ME",
  "Instaladora Garanhuns Comércio de Materiais Elétricos Ltda",
  "Alfa ME",
  "Construtora Atlântico Engenharia e Instalações Ltda",
];
const highRisk = names.map((customerName, index) => {
  const n = String(index + 1);
  return {
    customerCode: `C010${n}`,
    customerName,
    segment: "Instaladora",
    seller: { code: "V01", name: "Patrícia Lins" },
    band: "HIGH",
    probability: 0.9 - index * 0.01,
    mainReason:
      "Sem compras há 120 dias, abaixo da frequência habitual da carteira",
    calculatedAt: "2026-12-01T09:00:00.000Z",
    lastPurchaseAt: null,
    revenueLast12MonthsCents: 0,
    lastContact: null,
  };
});

const portfolio = [
  {
    code: "C0500",
    legalName: "Alfa Materiais Elétricos Ltda",
    cnpj: "46042350000111",
    city: "Recife",
    state: "PE",
    sellerCode: "V01",
    status: "ACTIVE",
    availableLimitCents: 100_000,
  },
];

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

async function simulateApi(page: Page, risks = highRisk) {
  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(
    /localhost:3001\/(auth|sync|churn-risks|customers|orders)/,
    async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return answer(route, 204);
      if (request.headers()["authorization"] !== `Bearer ${TOKEN}`)
        return answer(route, 401, { status: 401 });
      const url = new URL(request.url());
      if (url.pathname === "/auth/me") return answer(route, 200, seller);
      if (url.pathname === "/sync/status")
        return answer(route, 200, {
          customers: synced,
          products: synced,
          receivables: synced,
        });
      if (url.pathname === "/churn-risks")
        return answer(route, 200, {
          items: url.searchParams.get("band") === "HIGH" ? risks : [],
        });
      if (url.pathname === "/customers")
        return answer(route, 200, { items: portfolio });
      if (url.pathname === "/orders") return answer(route, 200, { items: [] });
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

/**
 * Every "Alto" badge has the same right edge and its top on the first line of
 * its customer's name, whatever the name's length (manual check 2026-12-09).
 */
async function expectBadgesAligned(links: Locator) {
  const count = await links.count();
  const rights: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const link = links.nth(index);
    const badge = await link.getByText("Alto", { exact: true }).boundingBox();
    const name = await link
      .getByText(names[index] ?? "", { exact: true })
      .boundingBox();
    if (!badge || !name) throw new Error(`Item ${String(index)} not laid out`);
    expect(
      Math.abs(badge.y - name.y),
      `badge top of item ${String(index)}`,
    ).toBeLessThanOrEqual(6);
    rights.push(badge.x + badge.width);
  }
  const spread = Math.max(...rights) - Math.min(...rights);
  expect(spread, "badge right edges").toBeLessThanOrEqual(1);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("F28 / US-028 seller's high-risk block across widths", () => {
  test("wraps a 40-character customer code at 390 px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    const code = "X".repeat(40);
    await simulateApi(
      page,
      highRisk.map((item, index) =>
        index === 0 ? { ...item, customerCode: code } : item,
      ),
    );
    await page.goto("/clientes");

    const block = page.getByRole("region", {
      name: "Seus clientes em risco alto",
    });
    const link = block.getByRole("link").first();
    const customerCode = link.getByText(code, { exact: true });
    await expect(customerCode).toBeVisible();
    await expectNoHorizontalScroll(page);
    const codeBox = await customerCode.boundingBox();
    const linkBox = await link.boundingBox();
    if (!codeBox || !linkBox) throw new Error("Customer code was not laid out");
    expect(codeBox.x + codeBox.width).toBeLessThanOrEqual(
      linkBox.x + linkBox.width,
    );
  });

  for (const width of [390, 768, 1280]) {
    test(`fits at ${width} px and works with the keyboard`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page);
      await page.goto("/clientes");

      const block = page.getByRole("region", {
        name: "Seus clientes em risco alto",
      });
      await expect(block).toBeVisible();
      const links = block.getByRole("link");
      await expect(links).toHaveCount(5);
      await expect(block).toContainText("Calculado em 01/12/2026");
      const overflow = await block.evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
      await expectBadgesAligned(links);

      // Each customer, then Ver todos, in order.
      const firstLink = links.first();
      for (let step = 0; step < 20; step += 1) {
        await page.keyboard.press("Tab");
        if (await firstLink.evaluate((link) => link === document.activeElement))
          break;
      }
      await expect(firstLink).toBeFocused();
      for (let index = 1; index < 5; index += 1) {
        await page.keyboard.press("Tab");
        await expect(links.nth(index)).toBeFocused();
      }
      await page.keyboard.press("Tab");
      const expand = block.getByRole("button", { name: "Ver todos (7)" });
      await expect(expand).toBeFocused();
      const box = await expand.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);

      await page.keyboard.press("Enter");
      await expect(links).toHaveCount(7);
      await expectBadgesAligned(links);
      await expect(links.nth(5)).toBeFocused();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      await page.keyboard.press("Tab");
      await expect(links.nth(6)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/\/clientes\/C0107$/);
    });
  }
});
