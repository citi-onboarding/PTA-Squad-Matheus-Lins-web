import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

const admin = {
  id: 1,
  name: "Ana Admin",
  email: "ana@example.test",
  role: "ADMIN",
};
const user = {
  id: 2,
  name: "Beatriz Exemplo",
  email: "beatriz@example.test",
  role: "SELLER",
  sellerCode: "ERP-002",
  active: true,
};
// Task #28 (2026-12-08): a deactivated account stays listed with its badge.
const deactivated = {
  id: 3,
  name: "Carla Desligada de Nome Bem Comprido",
  email: "carla.desligada.com.nome.comprido@example.test",
  role: "SELLER",
  sellerCode: "ERP-003",
  active: false,
};
const runs = [
  {
    type: "ERP_SYNC",
    entity: "products",
    startedAt: "2026-12-07T12:00:00.000Z",
    finishedAt: "2026-12-07T12:01:00.000Z",
    result: "FAILURE",
    itemsRead: 123,
    itemsRejected: 4,
    error: "erp error: http 503",
  },
  {
    type: "ERP_SYNC",
    entity: "customers",
    startedAt: "2026-12-07T11:00:00.000Z",
    finishedAt: "2026-12-07T11:02:00.000Z",
    result: "SUCCESS",
    itemsRead: 12,
    itemsRejected: 0,
    error: null,
  },
];
const synced = {
  lastAttemptAt: "2026-12-07T12:01:00.000Z",
  lastSuccessAt: "2026-12-07T11:02:00.000Z",
  lastResult: "SUCCESS",
};

function answer(route: Route, status: number, body?: unknown) {
  return route.fulfill({
    status,
    headers: {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, PATCH, OPTIONS",
      "access-control-allow-headers": "authorization, content-type, accept",
    },
    body: body === undefined ? "" : JSON.stringify(body),
  });
}

async function simulateApi(page: Page) {
  const requestedPages: number[] = [];
  await page.route(/localhost:3001\/(auth|sync|users)\b/, (route) => {
    const request = route.request();
    const { pathname, searchParams } = new URL(request.url());
    if (request.method() === "OPTIONS") return answer(route, 204);
    if (pathname === "/auth/login") {
      const { email, password } = request.postDataJSON() as {
        email: string;
        password: string;
      };
      return email === admin.email && password === "synthetic-admin-password"
        ? answer(route, 200, { token: "synthetic-admin-token", user: admin })
        : answer(route, 401);
    }
    if (request.headers()["authorization"] !== "Bearer synthetic-admin-token")
      return answer(route, 401);
    if (pathname === "/auth/me") return answer(route, 200, admin);
    if (pathname === "/sync/status")
      return answer(route, 200, {
        customers: synced,
        products: synced,
        receivables: synced,
      });
    if (pathname === "/users")
      return answer(route, 200, {
        items: [
          { ...admin, sellerCode: null, active: true },
          user,
          deactivated,
        ],
      });
    if (pathname === "/sync/runs") {
      const number = Number(searchParams.get("page") ?? 1);
      requestedPages.push(number);
      return answer(route, 200, {
        items:
          number === 1
            ? Array.from({ length: 50 }, (_, index) => ({
                ...runs[0],
                startedAt: new Date(
                  Date.UTC(2026, 11, 7, 12, 0, -index),
                ).toISOString(),
              }))
            : [runs[1]],
        page: number,
        pageSize: 50,
        totalItems: 51,
      });
    }
    return answer(route, 404);
  });

  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(admin.email);
  await page.getByLabel("Senha").fill("synthetic-admin-password");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin\/usuarios$/);
  return requestedPages;
}

async function expectAccessible(page: Page) {
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
}

for (const width of [390, 1280]) {
  test.describe(`F01 administration at ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("opens the labelled user form by keyboard and restores focus on close", async ({
      page,
    }) => {
      await simulateApi(page);
      await page.goto("/admin");
      await expect(page).toHaveURL(/\/admin\/usuarios$/);
      const records = page.getByRole(width === 390 ? "list" : "table", {
        name: "Usuários",
      });
      await expect(records).toContainText(user.email);
      await expect(records).toContainText(user.sellerCode);
      await expect(records).toContainText("Desativada");
      await expect(
        page.getByRole("button", { name: `Reativar ${deactivated.name}` }),
      ).toBeVisible();
      await expectAccessible(page);
      const trigger = page.getByRole("button", { name: /cadastrar usuário/i });
      await trigger.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: /cadastrar usuário/i });
      await expect(dialog.getByLabel("Nome")).toBeVisible();
      await expect(dialog.getByLabel("E-mail")).toBeVisible();
      await expect(dialog.getByLabel(/senha inicial/i)).toHaveAttribute(
        "type",
        "password",
      );
      await dialog
        .getByRole("combobox", { name: /papel/i })
        .selectOption("SELLER");
      await expect(dialog.getByLabel(/código do vendedor/i)).toBeVisible();
      await expectAccessible(page);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expectAccessible(page);
    });

    test("confirms a deactivation in an accessible dialog and cancels it by keyboard", async ({
      page,
    }) => {
      await simulateApi(page);
      const patches: string[] = [];
      page.on("request", (request) => {
        if (request.method() === "PATCH") patches.push(request.url());
      });
      await page.goto("/admin/usuarios");
      const trigger = page.getByRole("button", {
        name: `Desativar ${user.name}`,
      });
      await trigger.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", {
        name: `Desativar a conta de ${user.name}?`,
      });
      await expect(
        dialog.getByRole("button", { name: "Desativar conta" }),
      ).toBeVisible();
      await expectAccessible(page);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      expect(patches).toEqual([]);
    });

    test("keeps history fields readable and requests the next ERP page by keyboard", async ({
      page,
    }) => {
      const requestedPages = await simulateApi(page);
      await page.goto("/admin/sincronizacao");
      const records = page.getByRole(width === 390 ? "list" : "table", {
        name: "Sincronização com o ERP",
      });
      await expect(records).toBeVisible();
      const first = records
        .getByRole(width === 390 ? "listitem" : "row")
        .filter({ hasText: "123" })
        .first();
      for (const text of [
        /produtos|products/i,
        /09:00/,
        /09:01/,
        /falh/i,
        /503|erro de sincronização/i,
      ]) {
        await expect(first).toContainText(text);
      }
      const next = page.getByRole("button", { name: /próxima/i });
      await expect(
        page.getByRole("button", { name: /anterior/i }),
      ).toBeDisabled();
      await expectAccessible(page);
      await next.focus();
      await page.keyboard.press("Enter");
      await expect(records).toContainText(/clientes|customers/i);
      await expect(next).toBeDisabled();
      expect(requestedPages).toEqual([1, 2]);
      await expectAccessible(page);
    });
  });
}
