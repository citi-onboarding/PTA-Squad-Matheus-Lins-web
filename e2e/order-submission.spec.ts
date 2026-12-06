import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

const TOKEN = "e2e-session-token";
const STUCK =
  "Não refaça este pedido. O envio pode ter chegado ao ERP. Fale com a gerência para conferir antes de montar outro.";
const synced = {
  lastSuccessAt: "2026-12-02T15:00:00.000Z",
  lastAttemptAt: "2026-12-02T15:00:00.000Z",
  lastResult: "SUCCESS",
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

/** Order #42 for C0016 in `status`; a submission answers a price review. */
async function simulateApi(page: Page, status: string) {
  const order = {
    id: 42,
    customerCode: "C0016",
    status,
    items: [
      {
        productCode: "P0101",
        description: "Cabo flexível 2,5 mm",
        unit: "RL",
        quantity: 3,
        unitPriceCents: 18_990,
        subtotalCents: 56_970,
      },
    ],
    totalCents: 56_970,
    availableLimitCents: 250_000,
    excessCents: 0,
    updatedAt: "2026-12-02T15:08:00.000Z",
    canEdit: true,
  };

  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(
    /localhost:3001\/(auth|sync|customers|orders|products)/,
    async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return answer(route, 204);
      const path = new URL(request.url()).pathname;
      if (path === "/auth/me")
        return answer(route, 200, {
          id: 1,
          name: "Patrícia Lins",
          email: "patricia.lins@distrilux.test",
          role: "SELLER",
        });
      if (path === "/sync/status")
        return answer(route, 200, {
          customers: synced,
          products: synced,
          receivables: synced,
        });
      if (path === "/customers/C0016")
        return answer(route, 200, {
          code: "C0016",
          legalName: "Instaladora Garanhuns Ltda",
          status: "ACTIVE",
        });
      if (path === "/orders/42") return answer(route, 200, order);
      if (path === "/orders/42/submit")
        return answer(route, 409, {
          type: "about:blank",
          title: "Order submission",
          status: 409,
          detail: "Review the current ERP prices before submitting.",
          instance: "/orders/42/submit",
          requestId: "req-1",
          code: "PRICE_CHANGED",
          priceReviewId: "3f0c2b4e-8a1d-4c3e-9b7a-2d5e6f708192",
          changes: [
            {
              productCode: "P0101",
              oldUnitPriceCents: 18_990,
              newUnitPriceCents: 19_990,
            },
          ],
          totalCents: 59_970,
        });
      return answer(route, 404, { status: 404 });
    },
  );
}

async function expectAccessibleAndFitting(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(result.violations).toEqual([]);
}

test.describe("F07 / US-007 submission states", () => {
  for (const width of [390, 768, 1280]) {
    test(`fits the price review at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page, "DRAFT");
      await page.goto("/pedidos/42");

      const send = page.getByRole("button", { name: "Enviar ao ERP" });
      const box = await send.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      await send.click();

      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(
        dialog.getByRole("button", { name: "Confirmar" }),
      ).toBeVisible();
      await expectAccessibleAndFitting(page);
    });

    test(`fits the stuck order at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page, "SUBMITTING");
      await page.goto("/pedidos/42");

      await expect(page.getByText(STUCK)).toBeVisible();
      await expectAccessibleAndFitting(page);
    });
  }
});
