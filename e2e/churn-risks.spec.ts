import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// The e2e server serves only the built portal, so the API is answered here
// with the backend contracts (auth, sync status, churn risks, customers) of F27.
const TOKEN = "e2e-session-token";
const people = {
  manager: {
    id: 3,
    name: "Marina Costa",
    email: "marina.costa@distrilux.test",
    role: "MANAGER",
  },
  seller: {
    id: 1,
    name: "Patrícia Lins",
    email: "patricia.lins@distrilux.test",
    role: "SELLER",
  },
} as const;
const synced = {
  lastSuccessAt: "2026-12-06T15:00:00.000Z",
  lastAttemptAt: "2026-12-06T15:00:00.000Z",
  lastResult: "SUCCESS",
};

type LastContact = {
  contactedAt: string;
  user: { id: number; name: string };
  note: string | null;
};

/** Fictional customers at risk, with long names to stress narrow widths. */
const items: {
  customerCode: string;
  lastContact: LastContact | null;
  [field: string]: unknown;
}[] = [
  {
    customerCode: "C0016",
    customerName: "Instaladora Garanhuns Comércio de Materiais Elétricos Ltda",
    segment: "Instaladora",
    seller: { code: "V01", name: "Patrícia Lins" },
    band: "HIGH",
    probability: 0.91,
    mainReason: "Sem compras há 120 dias, abaixo da frequência habitual",
    calculatedAt: "2026-12-01T09:00:00.000Z",
    lastPurchaseAt: "2026-08-03T13:00:00.000Z",
    revenueLast12MonthsCents: 123_456_789,
    lastContact: {
      contactedAt: "2026-12-04T17:30:00.000Z",
      user: { id: 1, name: "Patrícia Lins" },
      note: "Ligou, vai comprar na semana que vem",
    },
  },
  {
    customerCode: "C0025",
    customerName: "Eletro Recife Ltda",
    segment: "Varejo",
    seller: { code: "V02", name: null },
    band: "MEDIUM",
    probability: 0.62,
    mainReason: "Compras caíram 60% no trimestre",
    calculatedAt: "2026-12-01T09:00:00.000Z",
    lastPurchaseAt: null,
    revenueLast12MonthsCents: 0,
    lastContact: null,
  },
];

const record = {
  code: "C0016",
  legalName: "Instaladora Garanhuns Comércio de Materiais Elétricos Ltda",
  cnpj: "46042350000111",
  city: "Garanhuns",
  state: "PE",
  sellerCode: "V01",
  status: "ACTIVE",
  availableLimitCents: 250_000,
  segment: "Instaladora",
  registeredAt: "2021-12-20T03:00:00.000Z",
  creditLimitCents: 1_000_000,
  openAmountCents: 500_000,
  overdueAmountCents: 0,
  lastUpdatedAt: "2026-12-06T15:00:00.000Z",
  overdueReceivables: [],
  churnRisk: {
    band: "HIGH",
    mainReason: "Sem compras há 120 dias, abaixo da frequência habitual",
    calculatedAt: "2026-12-01T09:00:00.000Z",
  },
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

async function simulateApi(page: Page, who: keyof typeof people) {
  const person = people[who];
  let listed = items.map((item) => ({ ...item }));
  await page.addInitScript((token) => {
    sessionStorage.setItem("distrilux.session-token", token);
  }, TOKEN);
  await page.route(
    /localhost:3001\/(auth|sync|churn-risks|customers|orders|contract-notices)/,
    async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return answer(route, 204);
      if (request.headers()["authorization"] !== `Bearer ${TOKEN}`)
        return answer(route, 401, { status: 401 });
      const path = new URL(request.url()).pathname;
      if (path === "/auth/me") return answer(route, 200, person);
      if (path === "/sync/status")
        return answer(route, 200, {
          customers: synced,
          products: synced,
          receivables: synced,
        });
      if (path === "/churn-risks") return answer(route, 200, { items: listed });
      const contact = /^\/churn-risks\/([^/]+)\/contacts$/.exec(path);
      if (contact && request.method() === "POST") {
        const code = decodeURIComponent(contact[1] ?? "");
        const { note } = request.postDataJSON() as { note: string | null };
        const user = { id: person.id, name: person.name };
        const contactedAt = "2026-12-06T17:30:00.000Z";
        listed = listed.map((item) =>
          item.customerCode === code
            ? { ...item, lastContact: { contactedAt, user, note } }
            : item,
        );
        return answer(route, 201, {
          id: 99,
          customerCode: code,
          contactedAt,
          note,
          user,
        });
      }
      if (path === "/customers/C0016") return answer(route, 200, record);
      if (path === "/orders") return answer(route, 200, { items: [] });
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

test.describe("F27 / US-027 Clientes em risco across widths", () => {
  // 1024 px: the portal menu leaves too little room for the table.
  for (const width of [390, 768, 1024, 1280]) {
    test(`fits at ${width} px and records a contact with the keyboard`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page, "manager");
      await page.goto("/clientes-em-risco");

      await expect(
        page.getByRole("heading", { level: 1, name: "Clientes em risco" }),
      ).toBeVisible();
      // The table from 1280 px, the labelled cards below it.
      const list =
        width >= 1280
          ? page.getByRole("table", { name: "Clientes em risco" })
          : page.getByRole("list", { name: "Clientes em risco" });
      await expect(list).toBeVisible();
      await expect(list).toContainText("Eletro Recife Ltda");
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      for (const target of [
        page.getByRole("combobox", { name: "Faixa de risco" }),
        page.getByRole("combobox", { name: "Vendedor" }),
        page.getByRole("combobox", { name: "Segmento" }),
        list.getByRole("button", {
          name: "Marcar contato com Eletro Recife Ltda",
        }),
      ]) {
        const box = await target.boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      }

      await list
        .getByRole("button", { name: "Marcar contato com Eletro Recife Ltda" })
        .focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Marcar contato" });
      await expect(dialog).toBeVisible();
      await expectAccessible(page);
      const note = dialog.getByRole("textbox", { name: "Nota (opcional)" });
      await note.focus();
      await page.keyboard.type("Ligou");
      await page.keyboard.press("Tab");
      await expect(
        dialog.getByRole("button", { name: "Registrar contato" }),
      ).toBeFocused();
      await page.keyboard.press("Enter");

      await expect(dialog).toBeHidden();
      await expect(list).toContainText("06/12/2026 às 14:30 · Marina Costa");
      await expectNoHorizontalScroll(page);
    });
  }
});

test.describe("F27 / US-004 churn risk in the customer record across widths", () => {
  for (const width of [390, 768, 1280]) {
    test(`fits the risk block at ${width} px and confirms a contact`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page, "seller");
      await page.goto("/clientes/C0016");

      const block = page.getByRole("region", {
        name: "Risco de deixar de comprar",
      });
      await expect(block).toContainText("Alto");
      await expect(block).toContainText("Calculado em 01/12/2026");
      const overflow = await block.evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      const action = block.getByRole("button", { name: "Marcar contato" });
      const box = await action.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      await action.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Marcar contato" });
      await dialog.getByRole("button", { name: "Registrar contato" }).focus();
      await page.keyboard.press("Enter");

      await expect(block).toContainText(
        "Contato registrado em 06/12/2026 às 14:30.",
      );
      await expectAccessible(page);
    });
  }
});
