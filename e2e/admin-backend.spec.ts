import { randomUUID } from "node:crypto";

import { expect, test } from "@playwright/test";
import type { APIRequestContext, Page } from "@playwright/test";

// This suite writes accounts. Supply only the isolated backend and synthetic
// fixtures prepared for task #28. VITE_API_URL must point to the same backend.
const settings = {
  api: process.env.VITE_API_URL,
  adminEmail: process.env.F01_ADMIN_EMAIL,
  adminPassword: process.env.F01_ADMIN_PASSWORD,
  managerEmail: process.env.F01_MANAGER_EMAIL,
  managerPassword: process.env.F01_MANAGER_PASSWORD,
  sellerCode: process.env.F01_SELLER_CODE,
  ownCustomer: process.env.F01_OWN_CUSTOMER,
  otherCustomer: process.env.F01_OTHER_CUSTOMER,
};

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function authenticate(
  request: APIRequestContext,
  email: string,
  password: string,
) {
  const response = await request.post(
    new URL("/auth/login", settings.api).href,
    {
      data: { email, password },
    },
  );
  expect(response.ok()).toBe(true);
  const { token } = (await response.json()) as { token: string };
  return { Authorization: `Bearer ${token}` };
}

test.describe("F01 / US-001 with the isolated Backend PR #24 (RN-08)", () => {
  test.skip(
    process.env.F01_REAL_BACKEND !== "1",
    "Requires disposable PostgreSQL and synthetic Backend PR #24 fixtures.",
  );

  test.beforeAll(() => {
    for (const [key, value] of Object.entries(settings)) {
      if (!value) throw new Error(`Missing F01 integration setting: ${key}`);
    }
    const url = new URL(settings.api!);
    if (
      url.protocol !== "http:" ||
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    )
      throw new Error("F01 integration requires a loopback API URL.");
    if (settings.ownCustomer === settings.otherCustomer)
      throw new Error(
        "F01 integration requires two distinct customer portfolios.",
      );
  });

  test("CA01 provisions a seller, scopes their portfolio and applies session changes", async ({
    page,
    request,
  }) => {
    const email = `f01-seller-${randomUUID()}@example.test`;
    const password = `synthetic-${randomUUID()}`;
    await page.goto("/admin/usuarios");
    await signIn(page, settings.adminEmail!, settings.adminPassword!);

    await page.getByRole("button", { name: /cadastrar usuário/i }).click();
    const form = page.getByRole("dialog", { name: /cadastrar usuário/i });
    await form.getByLabel("Nome").fill("Vendedor de integração F01");
    await form.getByLabel("E-mail").fill(email);
    await form.getByRole("combobox", { name: /papel/i }).selectOption("SELLER");
    await form.getByLabel(/código do vendedor/i).fill(settings.sellerCode!);
    await form.getByLabel(/senha inicial/i).fill(password);
    await form.getByRole("button", { name: /cadastrar/i }).click();
    await expect(page.getByRole("table", { name: "Usuários" })).toContainText(
      email,
    );

    await page.getByRole("button", { name: "Sair" }).click();
    await signIn(page, email, password);
    await expect(page).toHaveURL(/\/clientes$/);
    const portfolio = page.getByRole("table", { name: "Resultados da busca" });
    await expect(portfolio).toContainText(settings.ownCustomer!);
    await expect(portfolio).not.toContainText(settings.otherCustomer!);

    const session = await authenticate(request, email, password);
    const me = new URL("/auth/me", settings.api).href;
    await page.getByRole("button", { name: "Sair" }).click();
    await signIn(page, settings.adminEmail!, settings.adminPassword!);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/usuarios");
    const row = page
      .getByRole("table", { name: "Usuários" })
      .getByRole("row")
      .filter({ hasText: email });
    const editor = page.getByRole("dialog", { name: /editar/i });
    const edit = row.getByRole("button", { name: /editar/i });
    const save = editor.getByRole("button", { name: /salvar/i });
    await edit.click();
    await editor.getByLabel("Nome").fill("Vendedor F01 atualizado");
    await save.click();
    await expect(row).toContainText("Vendedor F01 atualizado");
    expect((await request.get(me, { headers: session })).status()).toBe(200);

    const replacement = `synthetic-${randomUUID()}`;
    await edit.click();
    await editor.getByLabel(/senha/i).fill(replacement);
    await save.click();
    await expect(editor).toBeHidden();
    expect((await request.get(me, { headers: session })).status()).toBe(401);
    const replacementSession = await authenticate(request, email, replacement);

    await edit.click();
    await editor
      .getByRole("combobox", { name: /papel/i })
      .selectOption("MANAGER");
    await save.click();
    await expect(row).toContainText("Gerente");
    expect(
      (await request.get(me, { headers: replacementSession })).status(),
    ).toBe(401);
    const updatedSession = await authenticate(request, email, replacement);
    const profile = await request.get(me, { headers: updatedSession });
    expect(await profile.json()).toMatchObject({ role: "MANAGER" });
  });

  test("CA05 denies both admin URLs in the browser and all four admin endpoints", async ({
    page,
    request,
  }) => {
    await page.goto("/admin/usuarios");
    await signIn(page, settings.managerEmail!, settings.managerPassword!);
    const denied = page.getByRole("heading", {
      name: "Você não tem acesso a esta página",
      exact: true,
    });
    await expect(denied).toBeVisible();
    await page.goto("/admin/sincronizacao");
    await expect(denied).toBeVisible();

    const headers = await authenticate(
      request,
      settings.managerEmail!,
      settings.managerPassword!,
    );
    for (const [method, path] of [
      ["GET", "/users"],
      ["POST", "/users"],
      ["PATCH", "/users/1"],
      ["GET", "/sync/runs?page=1"],
    ]) {
      const response = await request.fetch(new URL(path, settings.api).href, {
        method,
        headers,
        data: method === "GET" ? undefined : {},
      });
      expect(response.status()).toBe(403);
      expect(response.headers()["content-type"]).toContain(
        "application/problem+json",
      );
    }
  });
});
