import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// The e2e server serves only the built portal, so the API is answered here
// with the backend contracts (auth, sync status, customers).
const TOKEN = "e2e-session-token";
const seller = {
  id: 1,
  name: "Patrícia Lins",
  email: "patricia.lins@distrilux.test",
  role: "SELLER",
};
const customer = {
  code: "C0016",
  legalName: "Instaladora Garanhuns Ltda",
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
  overdueAmountCents: 250_000,
  lastUpdatedAt: "2026-11-30T17:00:00.000Z",
  overdueReceivables: [
    {
      number: 9001,
      installment: "1/3",
      amountCents: 250_000,
      dueAt: "2026-11-20T03:00:00.000Z",
      daysOverdue: 10,
    },
  ],
  churnRisk: null,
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

async function simulateApi(
  page: Page,
  role: "SELLER" | "MANAGER" | "ADMIN" = "SELLER",
) {
  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(/localhost:3001\/(auth|sync|customers)/, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") return answer(route, 204);
    const path = new URL(request.url()).pathname;
    if (request.headers()["authorization"] !== `Bearer ${TOKEN}`)
      return answer(route, 401, { status: 401 });
    if (path === "/auth/me") return answer(route, 200, { ...seller, role });
    if (path === "/sync/status")
      return answer(route, 200, {
        customers: synced,
        products: synced,
        receivables: synced,
      });
    if (path === "/customers") return answer(route, 200, { items: [customer] });
    if (path === "/customers/C0016") return answer(route, 200, record);
    if (path === "/customers/C0016/refresh" && request.method() === "POST")
      return answer(route, 200, {
        ...record,
        lastUpdatedAt: "2026-12-02T15:08:00.000Z",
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

for (const viewport of [
  { name: "390 px", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
]) {
  test.describe(`F04 / US-004 customer search and record at ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("searches and opens a record with the keyboard without accessibility violations", async ({
      page,
    }) => {
      await simulateApi(page);
      await page.goto("/clientes");

      await expect(
        page.getByRole("heading", { level: 1, name: "Clientes" }),
      ).toBeVisible();
      await expect(
        page.getByText("Sincronizado com o ERP em 30/11/2026 às 14:00"),
      ).toBeVisible();
      await expectAccessible(page);
      await expectNoHorizontalScroll(page);

      const field = page.getByRole("searchbox", { name: "Buscar cliente" });
      await field.focus();
      await page.keyboard.type("46.042.350/0001-11");
      // Tab only after the new results arrive, as a person waits for them;
      // the initial portfolio shown meanwhile is replaced while loading.
      const searched = page.waitForResponse(
        (response) =>
          response.request().method() === "GET" &&
          new URL(response.url()).searchParams.has("q"),
      );
      await page.keyboard.press("Enter");
      await searched;
      await expect(page).toHaveURL(/\/clientes\?q=/);
      // The search field keeps the focus, so Tab continues from it.
      await expect(field).toBeFocused();

      // DESIGN.md: a semantic table on wide screens, labelled cards at 390 px.
      const table = page.getByRole("table", { name: "Resultados da busca" });
      if (viewport.width >= 1280) {
        await expect(
          table.getByRole("columnheader", { name: "Razão social" }),
        ).toBeVisible();
      } else {
        await expect(table).toHaveCount(0);
        await expect(
          page.getByRole("list", { name: "Resultados da busca" }),
        ).toBeVisible();
      }

      // Natural keyboard order: Tab from the field (past Buscar) to the result.
      const result = page.getByRole("link", {
        name: /Instaladora Garanhuns Ltda/,
      });
      await expect(result).toBeVisible();
      let reached = false;
      for (let presses = 0; presses < 4 && !reached; presses++) {
        await page.keyboard.press("Tab");
        reached = await result.evaluate(
          (link) => link === document.activeElement,
        );
      }
      expect(reached).toBe(true);
      await page.keyboard.press("Enter");

      await expect(page).toHaveURL(/\/clientes\/C0016$/);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: "Instaladora Garanhuns Ltda",
        }),
      ).toBeVisible();
      await expect(page.getByText("10 dias")).toBeVisible();
      await expectAccessible(page);
      await expectNoHorizontalScroll(page);
    });
  });
}

test.describe("F04 portal menu at 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens the drop-down menu with the keyboard", async ({ page }) => {
    await simulateApi(page);
    await page.goto("/clientes");

    // "Menu da conta" also contains "Menu": the drop-down toggle is the exact one.
    const toggle = page.getByRole("button", { name: "Menu", exact: true });
    await toggle.focus();
    await page.keyboard.press("Enter");

    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const menu = page.getByRole("navigation", { name: "Menu principal" });
    const item = menu.getByRole("link", { name: "Clientes" });
    await expect(item).toBeVisible();

    // The items are in the focus order: Tab reaches them after the header's
    // remaining controls (Sair).
    let reached = false;
    for (let presses = 0; presses < 3 && !reached; presses++) {
      await page.keyboard.press("Tab");
      reached = await item.evaluate((link) => link === document.activeElement);
    }
    expect(reached).toBe(true);
    await expectAccessible(page);
  });
});

test.describe("F04 provisional and access-denied pages on desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("keeps each page title on a single line", async ({ page }) => {
    await simulateApi(page);

    for (const [path, title] of [
      ["/pedidos/novo", "Novo pedido"],
      ["/painel", "Você não tem acesso a esta página"],
    ] as const) {
      await page.goto(path);
      const heading = page.getByRole("heading", { level: 1, name: title });
      await expect(heading).toBeVisible();
      const lines = await heading.evaluate((element) =>
        Math.round(
          element.getBoundingClientRect().height /
            parseFloat(getComputedStyle(element).lineHeight),
        ),
      );
      expect(lines, `${path} title lines`).toBe(1);
      await expectAccessible(page);
    }
  });
});

test.describe("F04 search while typing at 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("searches and clears without Enter, keeping the focus", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto("/clientes");
    const field = page.getByRole("searchbox", { name: "Buscar cliente" });
    await expect(
      page.getByRole("list", { name: "Resultados da busca" }),
    ).toBeVisible();

    await field.pressSequentially("Garanhuns");
    await expect(page).toHaveURL(/\/clientes\?q=Garanhuns$/);
    await expect(field).toBeFocused();

    await field.fill("");
    await expect(page).toHaveURL(/\/clientes$/);
    await expect(field).toBeFocused();
    await expectAccessible(page);
  });
});

test.describe("F04 portal structure across widths", () => {
  for (const width of [1920, 2560]) {
    test(`floats the side menu along the screen edge at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page);
      await page.goto("/clientes");

      // MR2-04: the v2 sidebar floats 12 px from the edges, full height.
      const menu = page.getByRole("navigation", { name: "Menu principal" });
      await expect(menu).toBeVisible();
      const box = await menu.boundingBox();
      expect(box?.x).toBe(12);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeGreaterThanOrEqual(887);
      const brand = await menu.getByText(/^DistriLux/).boundingBox();
      // The lockup's tile comes first, so the word starts about 60 px in.
      expect((brand?.x ?? Infinity) - (box?.x ?? 0)).toBeLessThanOrEqual(64);
      await expectNoHorizontalScroll(page);
    });
  }

  test("uses the drop-down on a phone and the side menu from 768 px", async ({
    page,
  }) => {
    await simulateApi(page);
    const menuButton = page.getByRole("button", { name: "Menu", exact: true });
    const menu = page.getByRole("navigation", { name: "Menu principal" });

    // MR2-05: the v2 sidebar starts at 768 px.
    await page.setViewportSize({ width: 767, height: 1024 });
    await page.goto("/clientes");
    await expect(menuButton).toBeVisible();
    await expect(menu).toBeHidden();

    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(menu).toBeVisible();
    await expect(menuButton).toBeHidden();
  });

  for (const width of [320, 768]) {
    test(`keeps the CNPJ on one line in the cards at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page);
      await page.goto("/clientes");

      const cnpj = page
        .getByRole("list", { name: "Resultados da busca" })
        .getByText("46.042.350/0001-11");
      await expect(cnpj).toBeVisible();
      const lines = await cnpj.evaluate((element) =>
        Math.round(
          element.getBoundingClientRect().height /
            parseFloat(getComputedStyle(element).lineHeight),
        ),
      );
      expect(lines).toBe(1);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    });
  }
});

test.describe("F03 / US-003 refreshable customer record", () => {
  for (const width of [390, 768, 1280]) {
    test(`fits at ${width} px with the data time and Atualizar`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page);
      await page.goto("/clientes/C0016");

      await expect(
        page.getByText("Dados de 30/11/2026 às 14:00"),
      ).toBeVisible();
      const refresh = page.getByRole("button", { name: "Atualizar" });
      await expect(refresh).toBeVisible();
      const box = await refresh.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      await refresh.focus();
      await page.keyboard.press("Enter");
      await expect(
        page.getByText("Atualizado em 02/12/2026 às 12:08"),
      ).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    });
  }
});

test.describe("F04 / US-004 whole result row on a wide screen", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("opens the record from any cell of the row, through the row's one link", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto("/clientes");

    const row = page
      .getByRole("table", { name: "Resultados da busca" })
      .getByRole("row", { name: /Instaladora Garanhuns Ltda/ });
    await expect(row.getByRole("link")).toHaveCount(1);
    await expect(row.getByRole("link")).toHaveAccessibleName(
      "Instaladora Garanhuns Ltda",
    );

    // A person's click on the CNPJ cell: the pointer lands on the cell's
    // centre, wherever the row's link draws its click area.
    const cell = await row
      .getByRole("cell", { name: "46.042.350/0001-11" })
      .boundingBox();
    if (!cell) throw new Error("The CNPJ cell is not visible.");
    await page.mouse.click(cell.x + cell.width / 2, cell.y + cell.height / 2);

    await expect(page).toHaveURL(/\/clientes\/C0016$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Instaladora Garanhuns Ltda",
      }),
    ).toBeVisible();
  });
});

test.describe("F04 / US-004 / RN-08 portal scrollbars", () => {
  async function openPortal(page: Page, role: "MANAGER" | "ADMIN" = "MANAGER") {
    await simulateApi(page, role);
    await page.goto(role === "MANAGER" ? "/clientes" : "/admin/usuarios");
    const menu = page.getByRole("navigation", { name: "Menu principal" });
    await expect(menu).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    return menu;
  }

  test("uses thin design system scrollbars where the menu needs to scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 819, height: 614 });
    const menu = await openPortal(page);
    for (const surface of [page.locator("html"), menu]) {
      await expect
        .soft(surface)
        .toHaveCSS("scrollbar-width", "thin", { timeout: 1000 });
      await expect
        .soft(surface)
        .toHaveCSS("scrollbar-color", "rgb(146, 118, 197) rgb(21, 7, 43)", {
          timeout: 1000,
        });
    }
  });

  for (const width of [1024, 1092]) {
    test(`fits the manager menu at ${width} × 614 CSS px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 614 });
      const menu = await openPortal(page);
      expect(
        await menu.evaluate(
          (element) => element.scrollHeight - element.clientHeight,
        ),
      ).toBe(0);
    });
  }

  for (const role of ["MANAGER", "ADMIN"] as const) {
    test(`fits the ${role} menu at 1280 × 768 CSS px`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 768 });
      const menu = await openPortal(page, role);
      expect(
        await menu.evaluate(
          (element) => element.scrollHeight - element.clientHeight,
        ),
      ).toBe(0);
    });
  }

  test("keeps the shorter manager menu reachable by wheel and keyboard", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 819, height: 614 });
    const menu = await openPortal(page);
    const scrollTop = () => menu.evaluate((element) => element.scrollTop);
    const signOut = menu.getByRole("button", { name: "Sair" });

    expect(await scrollTop()).toBe(0);
    await menu.hover();
    await page.mouse.wheel(0, 500);
    await expect.poll(scrollTop).toBeGreaterThan(0);

    await menu.evaluate((element) => {
      element.scrollTop = 0;
    });
    await menu.getByRole("link").first().focus();
    for (const link of (await menu.getByRole("link").all()).slice(1)) {
      await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
    }
    await page.keyboard.press("Tab");
    await expect(signOut).toBeFocused();
    await page.keyboard.press("End");
    await expect.poll(scrollTop).toBeGreaterThan(0);
    await expectAccessible(page);
  });
});
