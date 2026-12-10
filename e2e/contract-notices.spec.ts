import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// The e2e server serves only the built portal, so the API is answered here
// with the backend contracts (auth, sync status, contracts, contract
// notices). Fictional data.
const TOKEN = "e2e-session-token";
const manager = {
  id: 3,
  name: "Fernanda Cavalcanti",
  email: "fernanda@distrilux.test",
  role: "MANAGER",
};
const synced = {
  lastSuccessAt: "2026-12-09T15:00:00.000Z",
  lastAttemptAt: "2026-12-09T15:00:00.000Z",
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
  let queue = [
    {
      contractId: 2,
      number: "CF-E2E-002",
      customerCode: "CLI-E2E-B",
      customerName: "Construtora Fictícia Litoral com Nome Bem Comprido S.A.",
      endDate: "2026-12-31",
      noticeDeadline: "2026-12-01",
      status: "NOTICE_OVERDUE",
    },
    {
      contractId: 3,
      number: "CF-E2E-003",
      customerCode: "CLI-E2E-C",
      customerName: "Instaladora Fictícia Sertão Ltda",
      endDate: "2027-02-27",
      noticeDeadline: "2026-12-29",
      status: "NOTICE_DUE",
    },
  ];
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
      if (url.pathname === "/contracts")
        return answer(route, 200, { items: [] });
      if (url.pathname === "/contract-notices")
        return answer(route, 200, { items: queue });
      const handled = /^\/contract-notices\/(\d+)\/handled$/.exec(url.pathname);
      if (handled && request.method() === "POST") {
        queue = queue.filter(
          ({ contractId }) => String(contractId) !== handled[1],
        );
        return answer(route, 201, {
          handledBy: { id: 3, name: "Fernanda Cavalcanti" },
          handledAt: "2026-12-09T15:00:00.000Z",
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

/** Presses Tab until `target` has the focus, as a keyboard user would. */
async function tabTo(page: Page, target: ReturnType<Page["getByRole"]>) {
  for (let step = 0; step < 40; step += 1) {
    if (await target.evaluate((element) => element === document.activeElement))
      return;
    await page.keyboard.press("Tab");
  }
  throw new Error("The target never received the focus.");
}

test.describe("F22 / US-022 contract notices at 390 px with the keyboard", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("goes from the banner to the queue and handles a notice without a mouse", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto("/contratos");

    await expect(page.getByText("2 contratos precisam de aviso")).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);

    const link = page.getByRole("link", { name: "Ver avisos" });
    await tabTo(page, link);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/contratos\/avisos$/);
    await expect(
      page.getByRole("heading", { name: "Avisos de contrato", level: 1 }),
    ).toBeVisible();
    const records = page.getByRole("list", { name: "Avisos de contrato" });
    await expect(records.getByText("Prazo de aviso vencido")).toBeVisible();
    await expect(records.getByText("Avisar até 29/12/2026")).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);

    const action = records
      .getByRole("listitem")
      .filter({ hasText: "CF-E2E-003" })
      .getByRole("button", {
        name: "Marcar como tratado o aviso do contrato CF-E2E-003",
      });
    await tabTo(page, action);
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", {
      name: "Marcar aviso como tratado",
    });
    await expect(dialog).toBeVisible();
    await expectAccessible(page);
    await tabTo(page, dialog.getByRole("textbox", { name: "Nota (opcional)" }));
    await page.keyboard.type("Liguei para o cliente");
    await tabTo(page, dialog.getByRole("button", { name: "Confirmar" }));
    await page.keyboard.press("Enter");

    await expect(
      page.getByText(
        "Aviso do contrato CF-E2E-003 tratado por Fernanda Cavalcanti em 09/12/2026",
      ),
    ).toBeVisible();
    await expect(records.getByText("CF-E2E-003")).toHaveCount(0);
    await expect(page.getByText("1 contrato precisa de aviso")).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});

/** How many lines the element's text takes on screen. */
async function lineCount(locator: ReturnType<Page["getByText"]>) {
  return locator.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const tops = [...range.getClientRects()].map((rect) =>
      Math.round(rect.top),
    );
    return new Set(tops).size;
  });
}

test.describe("F22 / US-022 contract notices at 768 px", () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test("keeps the labelled cards beside the portal menu", async ({ page }) => {
    await simulateApi(page);
    await page.goto("/contratos/avisos");

    await expect(
      page.getByRole("list", { name: "Avisos de contrato" }),
    ).toBeVisible();
    await expect(
      page.getByRole("table", { name: "Avisos de contrato" }),
    ).toBeHidden();
    await expectNoHorizontalScroll(page);
  });
});

test.describe("F22 / US-022 contract notices at 1280 px", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("shows the table with the number, state and action on one line each", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto("/contratos/avisos");

    const table = page.getByRole("table", { name: "Avisos de contrato" });
    await expect(table).toBeVisible();
    for (const text of [
      "CF-E2E-002",
      "Prazo de aviso vencido",
      "Marcar como tratado",
    ])
      expect(
        await lineCount(table.getByText(text, { exact: true }).first()),
      ).toBe(1);
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);
  });
});
