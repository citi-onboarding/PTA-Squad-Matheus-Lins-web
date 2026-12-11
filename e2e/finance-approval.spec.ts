import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// F08 / US-008, task #35. The e2e server serves only the built portal, so the
// API is answered here with the backend contracts of f08-finance-approval (#34).

const users = {
  seller: {
    id: 1,
    name: "Patrícia Lins",
    email: "patricia.lins@distrilux.test",
    role: "SELLER",
  },
  finance: {
    id: 4,
    name: "Sérgio Alves",
    email: "sergio.alves@distrilux.test",
    role: "FINANCE",
  },
} as const;
type Actor = keyof typeof users;

const synced = {
  lastSuccessAt: "2026-12-02T15:00:00.000Z",
  lastAttemptAt: "2026-12-02T15:00:00.000Z",
  lastResult: "SUCCESS",
};
const patricia = { id: 1, name: "Patrícia Lins" };
const LONG_NAME = "Instaladora Garanhuns Comércio de Materiais Elétricos Ltda";
const JUSTIFICATION =
  "Cliente antigo da carteira, sempre pagou em dia; pedido da obra do hospital regional.";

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

/** Answers the API as `actor`; the blocked order 8 and the queue keep state. */
async function simulateApi(page: Page, actor: Actor) {
  const token = `e2e-token-${actor}`;
  const state = {
    status: "CREDIT_BLOCKED",
    justification: null as string | null,
    builderStatus: "DRAFT",
    queue: [
      {
        id: 21,
        customerCode: "C0016",
        customerName: LONG_NAME,
        sellerName: "Patrícia Lins",
        totalCents: 123_456_789,
        availableLimitCents: -1_234_567,
        excessCents: 124_691_356,
        justification: JUSTIFICATION,
        forwardedAt: "2026-12-08T13:00:00.000Z",
      },
      {
        id: 22,
        customerCode: "C0025",
        customerName: "Eletro Recife Ltda",
        sellerName: "Marina Costa",
        totalCents: 300_000,
        availableLimitCents: 0,
        excessCents: 300_000,
        justification: "Pagamento antecipado combinado.",
        forwardedAt: "2026-12-09T13:00:00.000Z",
      },
    ],
  };
  const detail = () => ({
    id: 8,
    customerCode: "C0016",
    customerName: LONG_NAME,
    status: state.status,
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
    totalCents: 2_500_000,
    availableLimitCents: 250_000,
    excessCents: 2_250_000,
    updatedAt: "2026-12-02T13:05:00.000Z",
    erpOrderNumber: null,
    source: "PORTAL",
    createdAt: "2026-12-02T13:00:00.000Z",
    createdBy: patricia,
    canEdit: state.status === "CREDIT_BLOCKED",
    forwardJustification: state.justification,
    refusalReason: null,
  });

  await page.addInitScript((value) => {
    sessionStorage.setItem("distrilux.session-token", value);
  }, token);
  await page.route(
    /localhost:3001\/(auth|sync|orders|customers|finance)/,
    async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return answer(route, 204);
      if (request.headers()["authorization"] !== `Bearer ${token}`)
        return answer(route, 401, { status: 401 });
      const path = new URL(request.url()).pathname;
      if (path === "/auth/me") return answer(route, 200, users[actor]);
      if (path === "/sync/status")
        return answer(route, 200, {
          customers: synced,
          products: synced,
          receivables: synced,
        });
      if (path === "/orders/8") return answer(route, 200, detail());
      if (path === "/orders/8/history")
        return answer(route, 200, {
          items: [
            {
              from: null,
              to: "DRAFT",
              at: "2026-12-02T13:00:00.000Z",
              user: patricia,
              note: null,
            },
            {
              from: "DRAFT",
              to: "CREDIT_BLOCKED",
              at: "2026-12-02T13:05:00.000Z",
              user: null,
              note: "Limite insuficiente.",
            },
            ...(state.justification
              ? [
                  {
                    from: "CREDIT_BLOCKED",
                    to: "AWAITING_FINANCE",
                    at: "2026-12-11T13:00:00.000Z",
                    user: patricia,
                    note: state.justification,
                  },
                ]
              : []),
          ],
        });
      if (path === "/orders/8/forward-to-finance") {
        const body = request.postDataJSON() as { justification: string };
        state.status = "AWAITING_FINANCE";
        state.justification = body.justification;
        return answer(route, 200, detail());
      }
      // Order 9: a draft above the limit in the order builder (design D8).
      if (path === "/orders/9")
        return answer(route, 200, {
          ...detail(),
          id: 9,
          status: state.builderStatus,
          canEdit: state.builderStatus !== "AWAITING_FINANCE",
          forwardJustification:
            state.builderStatus === "AWAITING_FINANCE" ? JUSTIFICATION : null,
        });
      if (path === "/orders/9/history")
        return answer(route, 200, { items: [] });
      if (path === "/orders/9/submit") {
        state.builderStatus = "CREDIT_BLOCKED";
        return answer(route, 422, {
          status: 422,
          detail: "Limite insuficiente.",
          reason: "CREDIT_LIMIT_EXCEEDED",
          availableLimitCents: 250_000,
          totalCents: 2_500_000,
          excessCents: 2_250_000,
        });
      }
      if (path === "/orders/9/forward-to-finance") {
        state.builderStatus = "AWAITING_FINANCE";
        return answer(route, 200, { id: 9, status: "AWAITING_FINANCE" });
      }
      // The builder recalculates the limit before the forward: still over it.
      if (path === "/customers/C0016" || path === "/customers/C0016/refresh")
        return answer(route, 200, {
          code: "C0016",
          legalName: LONG_NAME,
          cnpj: "46042350000111",
          city: "Garanhuns",
          state: "PE",
          sellerCode: "Patrícia Lins",
          status: "ACTIVE",
          availableLimitCents: 250_000,
        });
      if (path === "/products") return answer(route, 200, { items: [] });
      if (path === "/finance/queue")
        return answer(route, 200, { items: state.queue });
      const decision = /^\/orders\/(\d+)\/finance-(approval|refusal)$/.exec(
        path,
      );
      if (decision) {
        const id = Number(decision[1]);
        state.queue = state.queue.filter((item) => item.id !== id);
        return decision[2] === "approval"
          ? answer(route, 200, {
              id,
              status: "SENT_TO_ERP",
              erpOrderNumber: 98_300,
            })
          : answer(route, 200, {
              ...detail(),
              id,
              status: "REJECTED",
              refusalReason: "Títulos vencidos.",
            });
      }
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

/** Focuses a visible control and activates it with the keyboard only. */
async function press(page: Page, name: string) {
  const control = page
    .getByRole("button", { name, exact: true })
    .locator("visible=true")
    .first();
  await control.focus();
  await page.keyboard.press("Enter");
}

test.describe("F08 / US-008 the finance flow by keyboard", () => {
  for (const width of [390, 1280]) {
    test(`the seller forwards a blocked order at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page, "seller");
      await page.goto("/pedidos/8/detalhes");

      await expect(
        page.getByRole("heading", { level: 1, name: "Pedido #8" }),
      ).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      await press(page, "Encaminhar ao financeiro");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByLabel("Justificativa").focus();
      await page.keyboard.type(JUSTIFICATION);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
      await press(page, "Encaminhar");

      await expect(
        page
          .getByRole("region", { name: "Resumo do pedido" })
          .getByText("Aguardando financeiro"),
      ).toBeVisible();
      await expect(
        page.getByRole("list", { name: "Histórico do pedido" }),
      ).toContainText(JUSTIFICATION);
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    });

    test(`the seller forwards an over-limit draft from the builder at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page, "seller");
      await page.goto("/pedidos/9");

      await expect(
        page.getByText(/Passou .* do limite disponível/).first(),
      ).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);

      await press(page, "Encaminhar ao financeiro");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByLabel("Justificativa").focus();
      await page.keyboard.type(JUSTIFICATION);
      await expectAccessible(page);
      await press(page, "Encaminhar");

      await expect(
        page.getByRole("heading", { level: 1, name: "Pedido #9" }),
      ).toBeVisible();
      await expect(
        page
          .getByRole("region", { name: "Resumo do pedido" })
          .getByText("Aguardando financeiro"),
      ).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    });

    test(`finance approves one order and refuses another at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulateApi(page, "finance");
      await page.goto("/financeiro/fila");

      await expect(
        page.getByRole("heading", { level: 1, name: "Fila do financeiro" }),
      ).toBeVisible();
      await expect(
        page.getByText(JUSTIFICATION).locator("visible=true").first(),
      ).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
      for (const name of ["Aprovar pedido #21", "Recusar pedido #21"]) {
        const box = await page
          .getByRole("button", { name })
          .locator("visible=true")
          .first()
          .boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      }

      await press(page, "Aprovar pedido #21");
      await expect(
        page
          .getByText("Pedido #21 aprovado e enviado ao ERP com o número 98300.")
          .first(),
      ).toBeVisible();

      await press(page, "Recusar pedido #22");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByLabel("Motivo da recusa").focus();
      await page.keyboard.type("Títulos vencidos.");
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
      await press(page, "Confirmar recusa");

      await expect(
        page.getByText("Pedido #22 recusado.").first(),
      ).toBeVisible();
      await expect(page.getByText("Nenhum pedido aguardando")).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectAccessible(page);
    });
  }
});
