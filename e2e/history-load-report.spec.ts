import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// F12 (US-012, task #32) in a real browser: Carga do histórico at 390, 768,
// and 1280 px. The e2e server serves only the built portal, so the API is
// answered here with the backend contract. Fictional data.
const TOKEN = "e2e-session-token";
const users = {
  admin: {
    id: 9,
    name: "Ana Fictícia",
    email: "ana@distrilux.test",
    role: "ADMIN",
  },
  manager: {
    id: 3,
    name: "Fernanda Cavalcanti",
    email: "fernanda@distrilux.test",
    role: "MANAGER",
  },
};
const synced = {
  lastSuccessAt: "2026-12-03T15:00:00.000Z",
  lastAttemptAt: "2026-12-03T15:00:00.000Z",
  lastResult: "SUCCESS",
};
const run = {
  startedAt: "2026-11-28T13:00:00.000Z",
  finishedAt: "2026-11-28T13:02:00.000Z",
  result: "SUCCESS",
};
const report = {
  files: [
    {
      file: "CUSTOMERS",
      fileName: "Clientes - Comercial.xlsx",
      runId: 11,
      ...run,
      read: 120,
      loaded: 112,
      corrected: 9,
      discarded: 6,
      pending: 2,
      byProblem: [
        {
          treatment: "PENDING",
          reason: "no_single_erp_customer",
          reasonLabel: "Nenhum ou mais de um cliente no ERP",
          count: 2,
        },
        {
          treatment: "CORRECTED",
          reason: "customer_by_name",
          reasonLabel: "Cliente identificado pelo nome",
          count: 9,
        },
      ],
    },
    {
      file: "ORDERS",
      fileName: "Pedidos 2025-2026 - Comercial.xlsx",
      runId: 12,
      ...run,
      read: 3400,
      loaded: 3380,
      corrected: 40,
      discarded: 15,
      pending: 5,
      byProblem: [
        {
          treatment: "DISCARDED",
          reason: "exact_duplicate",
          reasonLabel: "Linha repetida",
          count: 15,
        },
      ],
    },
    {
      file: "RECEIVABLES",
      fileName: "titulos.csv",
      runId: 13,
      ...run,
      read: 900,
      loaded: 870,
      corrected: 12,
      discarded: 18,
      pending: 12,
      byProblem: [
        {
          treatment: "PENDING",
          reason: "customer_not_in_erp",
          reasonLabel: "Cliente não está no ERP",
          count: 12,
        },
      ],
    },
  ],
};
const issues = {
  items: [
    {
      id: 1,
      file: "RECEIVABLES",
      rowNumber: 14,
      treatment: "PENDING",
      reason: "customer_not_in_erp",
      reasonLabel: "Cliente não está no ERP",
      originalValue: "C9901",
      correctedValue: null,
      rawRow: "894014;C9901;40480;3/3;100,00;02/01/2025;01/04/2025;;Em aberto",
    },
    {
      id: 2,
      file: "CUSTOMERS",
      rowNumber: 8,
      treatment: "CORRECTED",
      reason: "customer_by_name",
      reasonLabel: "Cliente identificado pelo nome",
      originalValue: "Empresa Fictícia Alfa",
      correctedValue: "C0021",
      rawRow: null,
    },
  ],
  page: 1,
  pageSize: 50,
  total: 2,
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

async function simulateApi(page: Page, actor: keyof typeof users) {
  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(/localhost:3001\//, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") return answer(route, 204);
    const path = new URL(request.url()).pathname;
    if (path === "/auth/me") return answer(route, 200, users[actor]);
    if (path === "/sync/status")
      return answer(route, 200, {
        customers: synced,
        products: synced,
        receivables: synced,
      });
    if (actor !== "admin" && path.startsWith("/history-load"))
      return answer(route, 403, { status: 403 });
    if (path === "/history-load/report") return answer(route, 200, report);
    if (path === "/history-load/issues") return answer(route, 200, issues);
    return answer(route, 404, { status: 404 });
  });
}

const axe = (page: Page) =>
  new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

for (const width of [390, 768, 1280]) {
  test(`F12 shows Carga do histórico at ${width} px without horizontal scrolling or axe violations`, async ({
    page,
  }) => {
    await simulateApi(page, "admin");
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/admin/carga");

    await expect(
      page.getByRole("region", { name: "titulos.csv" }),
    ).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Problemas da carga" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    // The count labels of a file block never overlap one another.
    const overlaps = await page
      .getByRole("region", { name: "titulos.csv" })
      .locator("dt")
      .evaluateAll((terms) =>
        terms.some((term, index) =>
          terms.slice(index + 1).some((other) => {
            const a = term.getBoundingClientRect();
            const b = other.getBoundingClientRect();
            return (
              a.left < b.right &&
              b.left < a.right &&
              a.top < b.bottom &&
              b.top < a.bottom
            );
          }),
        ),
      );
    expect(overlaps).toBe(false);
    expect((await axe(page)).violations).toEqual([]);
  });
}

test("F12 labels the issue cards and keeps every control at 44 px at 390 px", async ({
  page,
}) => {
  await simulateApi(page, "admin");
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/admin/carga");

  const card = page
    .getByRole("list", { name: "Problemas da carga" })
    .getByRole("listitem")
    .first();
  const terms = card.getByRole("term");
  await expect(terms).toHaveText(["Arquivo", "Linha", "Motivo", "Tratamento"]);
  for (const term of await terms.all()) await expect(term).toBeVisible();

  const see = page.getByRole("button", { name: /^Ver / });
  await expect(see.first()).toBeVisible();
  for (const box of await see.evaluateAll((buttons) =>
    buttons.map((button) => button.getBoundingClientRect().height),
  ))
    expect(box).toBeGreaterThanOrEqual(44);
});

test("F12 keeps the same spacing in every file card at 1280 px", async ({
  page,
}) => {
  await simulateApi(page, "admin");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin/carga");

  // Cards of different heights share a row; the shorter ones must not spread
  // their content to fill it.
  const gaps: number[] = [];
  for (const name of [
    "Clientes - Comercial.xlsx",
    "Pedidos 2025-2026 - Comercial.xlsx",
    "titulos.csv",
  ]) {
    const card = page.getByRole("region", { name });
    const run = await card.getByText(/^Última carga em/).boundingBox();
    const read = await card.getByText("Lidas", { exact: true }).boundingBox();
    const discarded = await card
      .getByText("Descartadas", { exact: true })
      .boundingBox();
    gaps.push(
      Math.round((read?.y ?? 0) - (run?.y ?? 0) - (run?.height ?? 0)),
      Math.round((discarded?.y ?? 0) - (read?.y ?? 0)),
    );
  }
  // [header gap, row pitch] per card: every card has the same pair.
  expect(gaps.slice(2), `gaps ${gaps.join(", ")}`).toEqual([
    ...gaps.slice(0, 2),
    ...gaps.slice(0, 2),
  ]);
});

test("F12 opens an issue with the keyboard and shows its original line at 390 px", async ({
  page,
}) => {
  await simulateApi(page, "admin");
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/admin/carga");

  const open = page.getByRole("button", {
    name: "Abrir linha 14 de titulos.csv",
  });
  await open.focus();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: "Linha 14 de titulos.csv" });
  await expect(dialog).toContainText("Linha original");
  await expect(dialog).toContainText("894014;C9901;40480;3/3;100,00");
  // The whole line wraps inside the dialog instead of being cut (F12 #33).
  const line = await dialog.getByText(/^894014;C9901;/).boundingBox();
  const box = await dialog.boundingBox();
  expect(line && box && line.x + line.width).toBeLessThanOrEqual(
    (box?.x ?? 0) + (box?.width ?? 0),
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
  // The title keeps a gap from the first field instead of touching it.
  const title = await dialog.getByRole("heading").boundingBox();
  const reason = await dialog.getByText("Motivo").boundingBox();
  expect(
    (reason?.y ?? 0) - ((title?.y ?? 0) + (title?.height ?? 0)),
  ).toBeGreaterThanOrEqual(12);
  expect((await axe(page)).violations).toEqual([]);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
});

test("F12 tells the manager there is no access to Carga do histórico", async ({
  page,
}) => {
  await simulateApi(page, "manager");
  await page.goto("/admin/carga");

  await expect(
    page.getByText("Você não tem acesso a esta página"),
  ).toBeVisible();
});
