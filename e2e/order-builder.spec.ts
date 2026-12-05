import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// The e2e server serves only the built portal, so the API is answered here
// with the backend contracts (auth, sync status, customers, orders, products).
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
const catalog = [
  {
    code: "P0101",
    description: "Cabo flexível 2,5 mm",
    unit: "RL",
    listPriceCents: 18_990,
  },
  {
    code: "P0202",
    description: "Cabo PP 3x1,5 mm",
    unit: "M",
    listPriceCents: 790,
  },
  {
    code: "P0303",
    description: "Disjuntor bipolar 20 A",
    unit: "UN",
    listPriceCents: 4_590,
  },
  {
    code: "P0404",
    description: "Eletroduto corrugado 25 mm",
    unit: "M",
    listPriceCents: 320,
  },
  {
    code: "P0505",
    description: "Tomada 2P+T 10 A",
    unit: "UN",
    listPriceCents: 1_290,
  },
  {
    code: "P0606",
    description: "Interruptor simples",
    unit: "UN",
    listPriceCents: 990,
  },
  {
    code: "P0707",
    description: "Quadro de distribuição 12 disjuntores",
    unit: "UN",
    listPriceCents: 15_900,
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

/** A draft #42 for C0016 with `count` items, kept in memory like the backend. */
async function simulateApi(page: Page, count: number) {
  const lines = catalog
    .slice(0, count)
    .map((p) => ({ code: p.code, quantity: 2 }));
  const order = () => {
    const items = lines.map((line) => {
      const p = catalog.find((c) => c.code === line.code)!;
      return {
        productCode: p.code,
        description: p.description,
        unit: p.unit,
        quantity: line.quantity,
        unitPriceCents: p.listPriceCents,
        subtotalCents: p.listPriceCents * line.quantity,
      };
    });
    const totalCents = items.reduce((sum, i) => sum + i.subtotalCents, 0);
    return {
      id: 42,
      customerCode: "C0016",
      status: "DRAFT",
      items,
      totalCents,
      availableLimitCents: 250_000,
      excessCents: Math.max(0, totalCents - 250_000),
      updatedAt: "2026-12-02T15:08:00.000Z",
      canEdit: true,
    };
  };

  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(
    /localhost:3001\/(auth|sync|customers|orders|products)/,
    async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return answer(route, 204);
      if (request.headers()["authorization"] !== `Bearer ${TOKEN}`)
        return answer(route, 401, { status: 401 });
      const url = new URL(request.url());
      const path = url.pathname;
      if (path === "/auth/me") return answer(route, 200, seller);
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
      if (path === "/products") {
        const q = (url.searchParams.get("q") ?? "").toLowerCase();
        return answer(route, 200, {
          items: catalog.filter((p) => p.description.toLowerCase().includes(q)),
        });
      }
      if (path === "/orders/42") return answer(route, 200, order());
      if (path === "/orders/42/items" && request.method() === "POST") {
        const { productCode, quantity } = request.postDataJSON() as {
          productCode: string;
          quantity: number;
        };
        const line = lines.find((l) => l.code === productCode);
        if (line) line.quantity += quantity;
        else lines.push({ code: productCode, quantity });
        return answer(route, 200, order());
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

test.describe("F05 / F06 new order screen across widths", () => {
  for (const width of [390, 768, 1280]) {
    test(`fits at ${width} px and adds a product with the keyboard`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page, 6);
      await page.goto("/pedidos/42");

      await expect(
        page.getByText("Rascunho #42 salvo automaticamente às 12:08"),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Itens do pedido (6/50)" }),
      ).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      // Touch targets of at least 44 px for the fields and buttons in use.
      for (const target of [
        page.getByRole("textbox", { name: "Quantidade de P0101" }),
        page.getByRole("button", { name: "Remover P0101" }),
        page.getByRole("button", { name: "Salvar rascunho e sair" }),
      ]) {
        const box = await target.boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      }

      const search = page.getByRole("searchbox", { name: "Adicionar produto" });
      await search.focus();
      await page.keyboard.type("quadro");
      await expect(
        page.getByRole("list", { name: "Produtos encontrados" }),
      ).toBeVisible();
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("heading", { name: "Itens do pedido (7/50)" }),
      ).toBeVisible();
      await expect(search).toBeFocused();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    });
  }

  test("keeps the total and the limit fixed in the footer at 390 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await simulateApi(page, 7);
    await page.goto("/pedidos/42");

    const footer = page.getByRole("region", { name: "Resumo do pedido" });
    await expect(footer).toBeVisible();
    for (const scroll of ["top", "bottom"] as const) {
      await page.evaluate(
        (where) =>
          window.scrollTo(0, where === "top" ? 0 : document.body.scrollHeight),
        scroll,
      );
      await expect(footer).toBeInViewport();
      const box = await footer.boundingBox();
      expect(
        Math.round((box?.y ?? 0) + (box?.height ?? 0)),
      ).toBeGreaterThanOrEqual(699);
    }
    await expect(footer.getByText("Total do pedido")).toBeVisible();
    await expect(footer.getByText("Limite disponível")).toBeVisible();
    await expect(footer.getByText("Disponível após o pedido")).toBeVisible();
    await expect(footer.getByRole("progressbar")).toBeVisible();
  });

  test("keeps every focused control above the fixed footer at 390 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await simulateApi(page, 7);
    await page.goto("/pedidos/42");

    const footer = page.getByRole("region", { name: "Resumo do pedido" });
    await expect(footer).toBeVisible();
    await page.getByRole("searchbox", { name: "Adicionar produto" }).focus();
    const covered: string[] = [];
    for (let presses = 0; presses < 30; presses++) {
      await page.keyboard.press("Tab");
      const hidden = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        const bar = document.querySelector('[aria-label="Resumo do pedido"]');
        if (!active || !bar || active === document.body || bar.contains(active))
          return null;
        const box = active.getBoundingClientRect();
        const top = bar.getBoundingClientRect().top;
        return box.bottom > top + 1
          ? (active.getAttribute("aria-label") ?? active.textContent)
          : null;
      });
      if (hidden) covered.push(hidden);
    }
    expect(covered).toEqual([]);
  });

  test("shows the limit box beside the items at 1280 px without the footer", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await simulateApi(page, 3);
    await page.goto("/pedidos/42");

    await expect(
      page.getByRole("region", { name: "Limite do pedido" }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Resumo do pedido" }),
    ).toBeHidden();
  });
});
