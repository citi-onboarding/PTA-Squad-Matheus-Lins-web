import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// The e2e server serves only the built portal, so the API is answered here
// with the backend contracts (auth, sync status, orders) of F09.
const TOKEN = "e2e-session-token";
const seller = {
  id: 1,
  name: "Patrícia Lins",
  email: "patricia.lins@distrilux.test",
  role: "SELLER",
};
const synced = {
  lastSuccessAt: "2026-12-02T15:00:00.000Z",
  lastAttemptAt: "2026-12-02T15:00:00.000Z",
  lastResult: "SUCCESS",
};
const marina = { id: 3, name: "Marina Costa" };
const patricia = { id: 1, name: "Patrícia Lins" };

const orders = [
  {
    id: 9,
    customerCode: "C0016",
    customerName: "Instaladora Garanhuns Comércio de Materiais Elétricos Ltda",
    createdAt: "2026-12-03T13:00:00.000Z",
    totalCents: 123_456_789,
    status: "SUBMIT_ERROR",
    erpOrderNumber: null,
    source: "PORTAL",
    createdBy: patricia,
  },
  {
    id: 8,
    customerCode: "C0016",
    customerName: "Instaladora Garanhuns Comércio de Materiais Elétricos Ltda",
    createdAt: "2026-12-02T13:00:00.000Z",
    totalCents: 2_500_000,
    status: "CREDIT_BLOCKED",
    erpOrderNumber: null,
    source: "PORTAL",
    createdBy: marina,
  },
  {
    id: 7,
    customerCode: "C0025",
    customerName: "Eletro Recife Ltda",
    createdAt: "2026-12-01T13:00:00.000Z",
    totalCents: 150_000,
    status: "SENT_TO_ERP",
    erpOrderNumber: 98_123,
    source: "PDF",
    createdBy: patricia,
  },
];

/** A fictional customer record of Patrícia's portfolio (F04 contract). */
const record = {
  code: "C0016",
  legalName: "Instaladora Garanhuns Comércio de Materiais Elétricos Ltda",
  cnpj: "46042350000111",
  city: "Garanhuns",
  state: "PE",
  sellerCode: "Patrícia Lins",
  status: "ACTIVE",
  availableLimitCents: 250_000,
  segment: "Instaladora",
  registeredAt: "2021-12-20T03:00:00.000Z",
  creditLimitCents: 1_000_000,
  openAmountCents: 500_000,
  overdueAmountCents: 0,
  lastUpdatedAt: "2026-11-30T17:00:00.000Z",
  overdueReceivables: [],
  churnRisk: null,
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

async function simulateApi(page: Page) {
  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(
    /localhost:3001\/(auth|sync|orders|customers)/,
    async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return answer(route, 204);
      if (request.headers()["authorization"] !== `Bearer ${TOKEN}`)
        return answer(route, 401, { status: 401 });
      const path = new URL(request.url()).pathname;
      if (path === "/auth/me") return answer(route, 200, seller);
      if (path === "/sync/status")
        return answer(route, 200, {
          customers: synced,
          products: synced,
          receivables: synced,
        });
      if (path === "/orders") {
        const code = new URL(request.url()).searchParams.get("customerCode");
        return answer(route, 200, {
          items: code
            ? orders.filter((order) => order.customerCode === code)
            : orders,
        });
      }
      if (path === "/customers/C0016") return answer(route, 200, record);
      if (path === "/orders/8")
        return answer(route, 200, {
          ...orders[1],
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
              user: marina,
              note: null,
            },
            {
              from: "DRAFT",
              to: "CREDIT_BLOCKED",
              at: "2026-12-02T13:05:00.000Z",
              user: null,
              note: "Limite insuficiente.",
            },
          ],
        });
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

test.describe("F09 / US-009 Meus pedidos and the order detail across widths", () => {
  // 1024 px: the portal menu leaves too little room for the table.
  for (const width of [390, 768, 1024, 1280]) {
    test(`fits at ${width} px and opens a detail with the keyboard`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page);
      await page.goto("/pedidos");

      await expect(
        page.getByRole("heading", { level: 1, name: "Meus pedidos" }),
      ).toBeVisible();
      // The status filter also has an "Erro de envio" option: check the order shown.
      await expect(
        page.getByText("Erro de envio").locator("visible=true").first(),
      ).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      for (const target of [
        page.getByRole("searchbox", { name: "Buscar por cliente" }),
        page.getByRole("combobox", { name: "Status" }),
        page
          .getByRole("link", { name: "Ver pedido #8" })
          .locator("visible=true"),
      ]) {
        const box = await target.boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      }

      const open = page
        .getByRole("link", { name: "Ver pedido #8" })
        .locator("visible=true");
      await open.focus();
      await page.keyboard.press("Enter");

      await expect(
        page.getByRole("heading", { level: 1, name: "Pedido #8" }),
      ).toBeVisible();
      await expect(
        page.getByRole("list", { name: "Histórico do pedido" }),
      ).toContainText("Limite insuficiente.");
      await expect(
        page.getByRole("link", { name: "Continuar montando" }),
      ).toHaveCount(0);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    });
  }
});

test.describe("F09 / US-009 the customer's portal orders across widths", () => {
  for (const width of [390, 768, 1280]) {
    test(`fits the record block at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page);
      await page.goto("/clientes/C0016");

      const block = page.getByRole("region", {
        name: "Pedidos deste cliente no portal",
      });
      await expect(
        block.getByText("Marina Costa").locator("visible=true").first(),
      ).toBeVisible();
      const overflow = await block.evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      const open = block
        .getByRole("link", { name: "Ver pedido #8" })
        .locator("visible=true");
      const box = await open.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    });
  }
});

test.describe("F09 / US-009 whole order row (DESIGN.md Responsive table/list)", () => {
  for (const width of [390, 1280]) {
    test(`opens the detail from anywhere on the row at ${width} px, through its one link`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page);
      await page.goto("/pedidos");

      // The table from 1280 px, the labelled cards below it.
      const order8 = { has: page.getByText("#8", { exact: true }) };
      const row =
        width >= 1280
          ? page
              .getByRole("table", { name: "Meus pedidos" })
              .getByRole("row")
              .filter(order8)
          : page
              .getByRole("list", { name: "Meus pedidos" })
              .getByRole("listitem")
              .filter(order8);
      await expect(row.getByRole("link")).toHaveCount(1);

      // A person's click on the total, away from the "Ver pedido" link. The
      // taller v2 cards can put the row below the fold, so bring it in first.
      await row.scrollIntoViewIfNeeded();
      const total = await row.getByText(/25\.000,00/).boundingBox();
      if (!total) throw new Error("The order total is not visible.");
      await page.mouse.click(
        total.x + total.width / 2,
        total.y + total.height / 2,
      );

      await expect(page).toHaveURL(/\/pedidos\/8\/detalhes$/);
      await expect(
        page.getByRole("heading", { level: 1, name: "Pedido #8" }),
      ).toBeVisible();
    });
  }
});

test.describe("Task #36 Pedidos da equipe at 390 px by keyboard", () => {
  test("lists the team as cards and filters by seller, without horizontal scroll or axe violations", async ({
    page,
  }) => {
    await simulateApi(page);
    const sellerFilters: (string | null)[] = [];
    // Registered after simulateApi, so these answers win.
    await page.route(
      /localhost:3001\/(auth\/me|orders\/sellers|orders(\?.*)?)$/,
      async (route) => {
        const request = route.request();
        if (request.method() === "OPTIONS") return answer(route, 204);
        const url = new URL(request.url());
        if (url.pathname === "/auth/me")
          return answer(route, 200, {
            id: 3,
            name: "Marina Costa",
            email: "marina.costa@distrilux.test",
            role: "MANAGER",
          });
        if (url.pathname === "/orders/sellers")
          return answer(route, 200, {
            items: [
              { id: 3, name: "Marina Costa" },
              { id: 1, name: "Patrícia Lins" },
            ],
          });
        const sellerUserId = url.searchParams.get("sellerUserId");
        sellerFilters.push(sellerUserId);
        return answer(route, 200, {
          items: sellerUserId
            ? orders.filter(
                (order) => String(order.createdBy.id) === sellerUserId,
              )
            : orders,
        });
      },
    );
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/pedidos");

    await expect(
      page.getByRole("heading", { level: 1, name: "Pedidos da equipe" }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);

    const filter = page.getByRole("combobox", { name: "Vendedor" });
    for (
      let i = 0;
      i < 40 &&
      !(await filter.evaluate((element) => element === document.activeElement));
      i++
    )
      await page.keyboard.press("Tab");
    await expect(filter).toBeFocused();
    await filter.selectOption({ label: "Patrícia Lins" });

    await expect(page).toHaveURL(/vendedor=1/);
    await expect.poll(() => sellerFilters.at(-1)).toBe("1");
    await expectNoHorizontalScroll(page);
    await expectAccessible(page);
  });
});

test.describe("Task #38 cancelling an order at 390 px by keyboard", () => {
  test("cancels a credit-blocked order through the dialog with no axe violations", async ({
    page,
  }) => {
    await simulateApi(page);
    let cancelled = false;
    const cancelBodies: unknown[] = [];
    // Registered after simulateApi, so these answers win for order 8.
    await page.route(/localhost:3001\/orders\/8(\/cancel)?$/, async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return answer(route, 204);
      const detail = {
        ...orders[1],
        status: cancelled ? "CANCELLED" : "CREDIT_BLOCKED",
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
        availableLimitCents: 250_000,
        excessCents: 0,
        updatedAt: "2026-12-02T13:05:00.000Z",
        canEdit: true,
      };
      if (request.method() === "POST") {
        cancelBodies.push(request.postDataJSON());
        cancelled = true;
        return answer(route, 200, { ...detail, status: "CANCELLED" });
      }
      return answer(route, 200, detail);
    });
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/pedidos/8/detalhes");

    const cancel = page.getByRole("button", { name: "Cancelar pedido" });
    await expect(cancel).toBeVisible();
    for (
      let i = 0;
      i < 40 && !(await cancel.evaluate((el) => el === document.activeElement));
      i++
    )
      await page.keyboard.press("Tab");
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByText(
        "Cancelar este pedido? Ele não poderá ser enviado depois.",
      ),
    ).toBeVisible();
    await expectAccessible(page);
    await expectNoHorizontalScroll(page);
    const reason = dialog.getByLabel("Motivo (opcional)");
    for (
      let i = 0;
      i < 10 && !(await reason.evaluate((el) => el === document.activeElement));
      i++
    )
      await page.keyboard.press("Tab");
    await expect(reason).toBeFocused();
    await page.keyboard.type("Cliente desistiu.");
    await page.keyboard.press("Tab");
    await expect(
      dialog.getByRole("button", { name: "Confirmar cancelamento" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(
      page
        .getByRole("region", { name: "Resumo do pedido" })
        .getByText("Cancelado"),
    ).toBeVisible();
    expect(cancelBodies).toEqual([{ reason: "Cliente desistiu." }]);
    await expectAccessible(page);
  });
});
