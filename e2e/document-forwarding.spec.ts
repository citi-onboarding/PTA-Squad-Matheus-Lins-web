import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// The e2e server serves only the built portal, so the API is answered here
// with the backend contracts (auth, sync status, inbox) of F24.
const TOKEN = "e2e-session-token";
const finance = {
  id: 4,
  name: "Fábio Nunes",
  email: "fabio.nunes@distrilux.test",
  role: "FINANCE",
} as const;
const synced = {
  lastSuccessAt: "2026-12-06T15:00:00.000Z",
  lastAttemptAt: "2026-12-06T15:00:00.000Z",
  lastResult: "SUCCESS",
};

/** Fictional received documents, with long texts to stress narrow widths. */
const items = [
  {
    id: 12,
    fileName: "reclamacao-entrega-avariada-transportadora-agreste-dezembro.pdf",
    summary:
      "Reclamação de entrega: a entrega de ontem chegou com três caixas de cabos avariadas e o cliente pede contato urgente do setor de logística para combinar a troca.",
    forwardedByName: "Patrícia Lins",
    forwardedAt: "2026-12-06T17:30:00.000Z",
    note: "Ver com a logística e responder ao cliente ainda hoje.",
  },
  {
    id: 9,
    fileName: "aviso-mudanca.pdf",
    summary: "Aviso de mudança de endereço do cliente.",
    forwardedByName: "Marina Costa",
    forwardedAt: "2026-12-05T12:00:00.000Z",
    note: null,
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

async function simulateApi(page: Page) {
  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(/localhost:3001\//, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") return answer(route, 204);
    if (request.headers()["authorization"] !== `Bearer ${TOKEN}`)
      return answer(route, 401, { status: 401 });
    const path = new URL(request.url()).pathname;
    if (path === "/auth/me") return answer(route, 200, finance);
    if (path === "/sync/status")
      return answer(route, 200, {
        customers: synced,
        products: synced,
        receivables: synced,
      });
    if (path === "/documents/inbox") return answer(route, 200, { items });
    if (path === "/documents/12/file")
      return route.fulfill({
        status: 200,
        headers: { ...cors, "content-type": "application/pdf" },
        body: "%PDF-1.7\n%%EOF\n",
      });
    return answer(route, 404, { status: 404 });
  });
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

test.describe("F24 / US-024 Documentos recebidos", () => {
  test("fits at 390 px and opens from the menu with the keyboard only", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await simulateApi(page);
    await page.goto("/clientes");

    // Below 768 px the menu is the drop-down opened by "Menu".
    await page.getByRole("button", { name: "Menu", exact: true }).focus();
    await page.keyboard.press("Enter");
    const link = page
      .getByRole("navigation", { name: "Menu principal" })
      .getByRole("link", { name: "Documentos recebidos" });
    await link.focus();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/documentos\/recebidos$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Documentos recebidos" }),
    ).toBeVisible();
    const list = page.getByRole("list", { name: "Documentos recebidos" });
    await expect(list.getByRole("listitem")).toHaveCount(2);
    await expect(list).toContainText(
      "Encaminhado por Patrícia Lins em 06/12/2026 às 14:30",
    );
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);
  });

  for (const width of [768, 1280]) {
    test(`fits at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page);
      await page.goto("/documentos/recebidos");

      await expect(
        page
          .getByRole("list", { name: "Documentos recebidos" })
          .getByRole("listitem"),
      ).toHaveCount(2);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    });
  }
});

test.describe("Task #44 opening the PDF of a received document", () => {
  test("opens the PDF at 390 px by keyboard, without horizontal scroll or axe violations", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await simulateApi(page);
    await page.goto("/documentos/recebidos");

    const first = page
      .getByRole("list", { name: "Documentos recebidos" })
      .getByRole("listitem")
      .first();
    const open = first.getByRole("button", { name: "Abrir PDF" });
    await expect(open).toBeVisible();
    for (
      let i = 0;
      i < 40 &&
      !(await open.evaluate((element) => element === document.activeElement));
      i++
    )
      await page.keyboard.press("Tab");
    await expect(open).toBeFocused();
    await page.keyboard.press("Enter");

    const pdf = first.getByRole("region", { name: "PDF do documento" });
    await expect(pdf.locator('object[type="application/pdf"]')).toHaveAttribute(
      "data",
      /^blob:/,
    );
    await expect(
      first.getByRole("button", { name: "Fechar PDF" }),
    ).toBeFocused();
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);
  });
});
