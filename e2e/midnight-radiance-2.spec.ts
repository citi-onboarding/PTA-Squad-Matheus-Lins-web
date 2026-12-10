import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// MR2-04 to MR2-07 in a real browser: the v2 shell at 390, 768 and 1280 px,
// keyboard navigation, axe, and the Movimento switch. The e2e server serves only
// the built portal, so the API is answered here with the backend contracts.
const TOKEN = "e2e-session-token";
const manager = {
  id: 2,
  name: "Fernanda Albuquerque",
  email: "fernanda@distrilux.test",
  role: "MANAGER",
};
const synced = {
  lastSuccessAt: "2026-11-30T17:00:00.000Z",
  lastAttemptAt: "2026-11-30T17:00:00.000Z",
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
    /localhost:3001\/(auth|sync|customers|contract-notices)/,
    async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return answer(route, 204);
      const path = new URL(request.url()).pathname;
      if (request.headers()["authorization"] !== `Bearer ${TOKEN}`)
        return answer(route, 401, { status: 401 });
      if (path === "/auth/me") return answer(route, 200, manager);
      if (path === "/sync/status")
        return answer(route, 200, {
          customers: synced,
          products: synced,
          receivables: synced,
        });
      if (path === "/customers") return answer(route, 200, { items: [] });
      return answer(route, 404, { status: 404 });
    },
  );
}

const axe = (page: Page) =>
  new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

for (const width of [390, 768, 1280]) {
  test(`MR2-05 shows the v2 shell at ${width} px without horizontal scrolling or axe violations`, async ({
    page,
  }) => {
    await simulateApi(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/clientes");

    await expect(
      page.getByRole("status", { name: "Sincronização com o ERP" }),
    ).toContainText("Sincronizado com o ERP em 30/11/2026 às 14:00");
    expect(
      await page.locator("html").evaluate((root) => root.scrollWidth),
    ).toBeLessThanOrEqual(width);
    expect((await axe(page)).violations).toEqual([]);
  });
}

test("MR2-05 sizes the sidebar at 200 px on a tablet and 256 px on a desktop", async ({
  page,
}) => {
  await simulateApi(page);
  const nav = page.getByRole("navigation", { name: "Menu principal" });

  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/clientes");
  await expect(nav).toBeVisible();
  expect((await nav.boundingBox())?.width).toBe(200);

  await page.setViewportSize({ width: 1280, height: 900 });
  expect((await nav.boundingBox())?.width).toBe(256);
});

test("MR2-04 shows the brand in the sidebar on a desktop and in the header at 390 px", async ({
  page,
}) => {
  await simulateApi(page);
  const nav = page.getByRole("navigation", { name: "Menu principal" });
  const banner = page.getByRole("banner");

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/clientes");
  await expect(nav.getByText("DistriLux")).toBeVisible();
  await expect(banner).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(banner.getByText("DistriLux")).toBeVisible();
});

test("MR2-05 opens the glass drop-down from Menu at 390 px and returns focus on Escape", async ({
  page,
}) => {
  await simulateApi(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/clientes");

  const nav = page.getByRole("navigation", { name: "Menu principal" });
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await expect(nav).toBeHidden();

  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(nav).toBeVisible();
  await expect(
    nav.getByRole("link", { name: "Clientes", exact: true }),
  ).toBeVisible();
  await expect(nav.getByRole("button", { name: "Sair" })).toBeVisible();
  expect((await axe(page)).violations).toEqual([]);

  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await expect(menu).toBeFocused();
});

test("MR2-04 reaches the account menu and the Movimento switch from the keyboard", async ({
  page,
}) => {
  await simulateApi(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/clientes");

  const account = page.getByRole("button", { name: "Menu da conta" });
  await account.focus();
  await page.keyboard.press("Enter");
  const toggle = page.getByRole("switch", { name: "Movimento" });
  await expect(toggle).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(account).toBeFocused();
});

test("MR2-06 follows system reduced motion until the switch turns motion on", async ({
  page,
}) => {
  await simulateApi(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/clientes");

  await expect(page.locator("html")).toHaveClass(/\brm\b/);
  await expect(page.locator("[data-atmosphere]")).toHaveCount(0);

  await page.getByRole("button", { name: "Menu da conta" }).click();
  await page.getByRole("switch", { name: "Movimento" }).click();

  await expect(page.locator("html")).not.toHaveClass(/\brm\b/);
  // MR2-07: the internal pages never load the atmosphere.
  await page.waitForLoadState("networkidle");
  await expect(page.locator("[data-atmosphere]")).toHaveCount(0);

  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/\brm\b/);
});

for (const width of [390, 1280]) {
  test(`MR2-08 shows the charged sign-in at ${width} px without horizontal scrolling or axe violations`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/entrar");

    const card = page.getByRole("region", { name: "Entrar no portal" });
    const hero = page.getByRole("complementary", { name: "Sobre o portal" });
    await expect(card.getByLabel("E-mail")).toBeVisible();
    if (width >= 900) await expect(hero).toBeVisible();
    else await expect(hero).toBeHidden();
    // MR2-07: the atmosphere lives on the sign-in only.
    await expect(page.locator("[data-atmosphere]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    expect((await axe(page)).violations).toEqual([]);
  });
}
