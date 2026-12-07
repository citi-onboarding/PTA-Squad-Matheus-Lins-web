import { QueryClientProvider } from "@tanstack/react-query";
import {
  configure,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { ApiClientProvider } from "@/shared/lib/api/api-client-context";
import { createBrowserApiClient } from "@/shared/lib/api/client";
import {
  clearSessionToken,
  setSessionToken,
} from "@/shared/lib/auth/session-token";
import { reais } from "@/shared/lib/brl";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { routes } from "./router";

const API = "http://localhost:3001";

/** `reais` uses a no-break space, which Testing Library collapses on screen. */
const money = (cents: number) => reais(cents).replace(/\s/g, " ");

const users = {
  seller: { id: 1, name: "Patrícia Lins", email: "p@x.test", role: "SELLER" },
  manager: { id: 3, name: "Marina Costa", email: "m@x.test", role: "MANAGER" },
  finance: { id: 4, name: "Fábio Nunes", email: "f@x.test", role: "FINANCE" },
  admin: { id: 5, name: "Lucas Moura", email: "l@x.test", role: "ADMIN" },
} as const;
type Actor = keyof typeof users;

type Item = {
  customerCode: string;
  customerName: string;
  segment: string;
  seller: { code: string; name: string | null };
  band: "HIGH" | "MEDIUM" | "LOW";
  probability: number;
  mainReason: string;
  calculatedAt: string;
  lastPurchaseAt: string | null;
  revenueLast12MonthsCents: number;
  lastContact: {
    contactedAt: string;
    user: { id: number; name: string };
    note: string | null;
  } | null;
};

/**
 * Latest results, highest probability first, as the API (#24) returns them.
 * Times in UTC; 17:30Z is 14:30 in Recife.
 */
const allItems: Item[] = [
  {
    customerCode: "C0016",
    customerName: "Instaladora Garanhuns Ltda",
    segment: "Instaladora",
    seller: { code: "V01", name: "Patrícia Lins" },
    band: "HIGH",
    probability: 0.91,
    mainReason: "Sem compras há 120 dias",
    calculatedAt: "2026-12-01T09:00:00.000Z",
    lastPurchaseAt: "2026-08-03T13:00:00.000Z",
    revenueLast12MonthsCents: 1_234_567,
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
  {
    customerCode: "C0040",
    customerName: "Construtora Atlântico Ltda",
    segment: "Construtora",
    seller: { code: "V01", name: "Patrícia Lins" },
    band: "MEDIUM",
    probability: 0.55,
    mainReason: "Intervalo entre compras dobrou",
    calculatedAt: "2026-12-01T09:00:00.000Z",
    lastPurchaseAt: "2026-10-10T13:00:00.000Z",
    revenueLast12MonthsCents: 98_000,
    lastContact: null,
  },
  {
    customerCode: "C0050",
    customerName: "Revenda Boa Vista Ltda",
    segment: "Varejo",
    seller: { code: "V02", name: null },
    band: "LOW",
    probability: 0.12,
    mainReason: "Compras regulares",
    calculatedAt: "2026-12-01T09:00:00.000Z",
    lastPurchaseAt: "2026-11-28T13:00:00.000Z",
    revenueLast12MonthsCents: 4_500_000,
    lastContact: null,
  },
];

/** When the API records every contact in these tests: 14:30 in Recife. */
const CONTACTED_AT = "2026-12-06T17:30:00.000Z";

const record = (code: string, legalName: string, churnRisk: unknown) => ({
  code,
  legalName,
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
  lastUpdatedAt: "2026-11-30T17:00:00.000Z",
  overdueReceivables: [],
  churnRisk,
});

const highRisk = {
  band: "HIGH",
  mainReason: "Sem compras há 120 dias",
  calculatedAt: "2026-12-01T09:00:00.000Z",
};

const records: Record<string, ReturnType<typeof record>> = {
  C0016: record("C0016", "Instaladora Garanhuns Ltda", highRisk),
  C0050: record("C0050", "Revenda Boa Vista Ltda", {
    band: "LOW",
    mainReason: "Compras regulares",
    calculatedAt: "2026-12-01T09:00:00.000Z",
  }),
  C0030: record("C0030", "Comercial Sem Cálculo Ltda", null),
};

let items: Item[];
/** Query strings the listing received. */
let listCalls: URLSearchParams[];
let failNextList: boolean;
/** Bodies and customer codes of the contacts posted. */
let contactCalls: { code: string; body: unknown }[];
/** A status the next contact answers with instead of 201. */
let contactFailure: 404 | 500 | null;
/** What a refresh of C0030 answers: the ERP now has a risk for it. */
let refreshedRisk: unknown;

const actorOf = (request: Request) =>
  request.headers.get("Authorization")?.replace("Bearer token-", "") as
    Actor | undefined;

// Below the 5 s test timeout, so a missing element fails its query, not the test clock.
beforeAll(() => configure({ asyncUtilTimeout: 3_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

beforeEach(() => {
  items = allItems.map((item) => ({ ...item }));
  listCalls = [];
  failNextList = false;
  contactCalls = [];
  contactFailure = null;
  refreshedRisk = highRisk;
  server.use(
    http.get(`${API}/auth/me`, ({ request }) => {
      const actor = actorOf(request);
      return actor && actor in users
        ? HttpResponse.json(users[actor])
        : HttpResponse.json({ status: 401 }, { status: 401 });
    }),
    http.get(`${API}/churn-risks`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      listCalls.push(params);
      if (failNextList) {
        failNextList = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      const band = params.get("band");
      const sellerCode = params.get("sellerCode");
      const segment = params.get("segment");
      return HttpResponse.json({
        items: items.filter(
          (item) =>
            (band ? item.band === band : item.band !== "LOW") &&
            (!sellerCode || item.seller.code === sellerCode) &&
            (!segment || item.segment === segment),
        ),
      });
    }),
    http.post(
      `${API}/churn-risks/:code/contacts`,
      async ({ request, params }) => {
        const code = String(params.code);
        const body = (await request.json()) as { note: string | null };
        contactCalls.push({ code, body });
        if (contactFailure)
          return HttpResponse.json(
            {
              status: contactFailure,
              detail: "Customer C0016 was not found for this principal",
            },
            { status: contactFailure },
          );
        const actor = actorOf(request) ?? "manager";
        const user = { id: users[actor].id, name: users[actor].name };
        items = items.map((item) =>
          item.customerCode === code
            ? {
                ...item,
                lastContact: {
                  contactedAt: CONTACTED_AT,
                  user,
                  note: body.note,
                },
              }
            : item,
        );
        return HttpResponse.json(
          {
            id: 99,
            customerCode: code,
            contactedAt: CONTACTED_AT,
            note: body.note,
            user,
          },
          { status: 201 },
        );
      },
    ),
    http.get(`${API}/customers/:code`, ({ params }) => {
      const found = records[String(params.code)];
      return found
        ? HttpResponse.json(found)
        : HttpResponse.json({ status: 404 }, { status: 404 });
    }),
    http.post(`${API}/customers/:code/refresh`, ({ params }) => {
      const found = records[String(params.code)];
      return found
        ? HttpResponse.json({
            ...found,
            churnRisk: refreshedRisk,
            lastUpdatedAt: "2026-12-06T17:00:00.000Z",
          })
        : HttpResponse.json({ status: 404 }, { status: 404 });
    }),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
});

function renderPortal(path: string, actor: Actor = "manager") {
  setSessionToken(`token-${actor}`);
  const client = createBrowserApiClient({ baseUrl: API });
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={client}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
  return { router, user: userEvent.setup() };
}

/** The desktop table of Clientes em risco, once loaded. */
async function riskTable() {
  return screen.findByRole("table", { name: "Clientes em risco" });
}

/** The table row of a customer. */
function rowOf(table: HTMLElement, customerName: string) {
  const row = within(table)
    .getAllByRole("row")
    .find((tr) => within(tr).queryByText(customerName));
  if (!row) throw new Error(`No row for ${customerName}`);
  return row;
}

/** The customer names in the table, in order. */
const shownCustomers = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    .map(
      (tr) =>
        allItems.find((item) => within(tr).queryByText(item.customerName))
          ?.customerName,
    );

const optionLabels = (select: HTMLElement) =>
  within(select)
    .getAllByRole("option")
    .map((option) => option.textContent);

/**
 * The query strings the listing received. With a seller or segment chosen the
 * page also lists the band alone for the filter options, in either order.
 */
const calls = () => listCalls.map((params) => Object.fromEntries(params));

describe(
  "F27 / US-027 access to Clientes em risco (RN-08)",
  { timeout: 15_000 },
  () => {
    it.each([
      ["manager", true],
      ["finance", true],
      ["seller", false],
      ["admin", false],
    ] as const)("shows the menu entry to %s: %s", async (actor, shown) => {
      renderPortal("/", actor);

      const menu = await screen.findByRole("navigation", {
        name: "Menu principal",
      });
      // Wait for the menu to list the role's pages before checking the entry.
      await within(menu).findAllByRole("link");
      const link = within(menu).queryByRole("link", {
        name: "Clientes em risco",
      });
      if (shown) expect(link).toHaveAttribute("href", "/clientes-em-risco");
      else expect(link).toBeNull();
    });

    it.each(["seller", "admin"] as const)(
      "refuses the page to %s without requesting the customers at risk",
      async (actor) => {
        renderPortal("/clientes-em-risco", actor);

        expect(
          await screen.findByRole("heading", {
            name: "Você não tem acesso a esta página",
          }),
        ).toBeVisible();
        expect(listCalls).toHaveLength(0);
      },
    );
  },
);

describe("F27 / US-027 list of customers at risk", { timeout: 15_000 }, () => {
  it("lists the customers in the order returned with every field", async () => {
    renderPortal("/clientes-em-risco");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Clientes em risco",
      }),
    ).toBeVisible();
    const table = await riskTable();
    expect(shownCustomers(table)).toEqual([
      "Instaladora Garanhuns Ltda",
      "Eletro Recife Ltda",
      "Construtora Atlântico Ltda",
    ]);

    const first = rowOf(table, "Instaladora Garanhuns Ltda");
    for (const text of [
      "C0016",
      "Patrícia Lins (V01)",
      "Alto",
      "Sem compras há 120 dias",
      "03/08/2026",
      money(1_234_567),
      "04/12/2026 às 14:30 · Patrícia Lins",
      "Ligou, vai comprar na semana que vem",
    ])
      expect(first).toHaveTextContent(text);
    expect(rowOf(table, "Eletro Recife Ltda")).toHaveTextContent("Médio");
    // The probability only orders the list.
    expect(first).not.toHaveTextContent(/0[.,]91|91\s?%/);
  });

  it("shows missing purchase, contact, and seller name", async () => {
    renderPortal("/clientes-em-risco");

    const row = rowOf(await riskTable(), "Eletro Recife Ltda");
    expect(row).toHaveTextContent("Sem compras");
    expect(row).toHaveTextContent("Sem contato registrado");
    expect(row).toHaveTextContent(money(0));
    expect(row).toHaveTextContent("V02");
    expect(row).not.toHaveTextContent("(V02)");
  });

  it("shows a seller whose name is the code once, in the list and the filter", async () => {
    // The ERP identifies the seller by name, so the code is the name.
    const seller = { code: "Patrícia Lins", name: "Patrícia Lins" };
    items = allItems
      .filter((item) => item.customerCode === "C0016")
      .map((item) => ({ ...item, seller }));
    renderPortal("/clientes-em-risco");

    const row = rowOf(await riskTable(), "Instaladora Garanhuns Ltda");
    expect(row).toHaveTextContent("Patrícia Lins");
    expect(row).not.toHaveTextContent("(Patrícia Lins)");
    await waitFor(() =>
      expect(
        optionLabels(screen.getByRole("combobox", { name: "Vendedor" })),
      ).toEqual(["Todos", "Patrícia Lins"]),
    );
  });
});

describe(
  "F27 / US-027 band, seller, and segment filters",
  { timeout: 15_000 },
  () => {
    it("lists high and medium by default, without a band", async () => {
      renderPortal("/clientes-em-risco");

      const band = await screen.findByRole("combobox", {
        name: "Faixa de risco",
      });
      expect(optionLabels(band)).toEqual([
        "Alto e médio",
        "Alto",
        "Médio",
        "Baixo",
      ]);
      expect(band).toHaveDisplayValue("Alto e médio");
      const table = await riskTable();
      expect(within(table).queryByText("Revenda Boa Vista Ltda")).toBeNull();
      expect(listCalls.length).toBeGreaterThan(0);
      expect(listCalls.every((params) => !params.has("band"))).toBe(true);
    });

    it("lists only the low band on request and keeps it in the address", async () => {
      const { router, user } = renderPortal("/clientes-em-risco");

      await riskTable();
      await user.selectOptions(
        screen.getByRole("combobox", { name: "Faixa de risco" }),
        "Baixo",
      );

      await waitFor(() =>
        expect(
          shownCustomers(
            screen.getByRole("table", { name: "Clientes em risco" }),
          ),
        ).toEqual(["Revenda Boa Vista Ltda"]),
      );
      expect(calls()).toContainEqual({ band: "LOW" });
      expect(router.state.location.search).toContain("faixa=LOW");
    });

    it("offers the sellers and segments of the listed customers", async () => {
      renderPortal("/clientes-em-risco");

      await riskTable();
      expect(
        optionLabels(screen.getByRole("combobox", { name: "Vendedor" })),
      ).toEqual(["Todos", "Patrícia Lins (V01)", "V02"]);
      expect(
        optionLabels(screen.getByRole("combobox", { name: "Segmento" })),
      ).toEqual(["Todos", "Construtora", "Instaladora", "Varejo"]);
    });

    it("lists only the customers of the chosen seller and segment", async () => {
      const { router, user } = renderPortal("/clientes-em-risco");

      await riskTable();
      await user.selectOptions(
        screen.getByRole("combobox", { name: "Vendedor" }),
        "Patrícia Lins (V01)",
      );
      await user.selectOptions(
        screen.getByRole("combobox", { name: "Segmento" }),
        "Construtora",
      );

      await waitFor(() =>
        expect(
          shownCustomers(
            screen.getByRole("table", { name: "Clientes em risco" }),
          ),
        ).toEqual(["Construtora Atlântico Ltda"]),
      );
      expect(calls()).toContainEqual({
        sellerCode: "V01",
        segment: "Construtora",
      });
      expect(router.state.location.search).toContain("vendedor=V01");
      expect(router.state.location.search).toContain("segmento=Construtora");
      // Every seller of the band is still offered after choosing one.
      expect(
        optionLabels(screen.getByRole("combobox", { name: "Vendedor" })),
      ).toContain("V02");
    });

    it("keeps the band, seller, and segment of the address", async () => {
      renderPortal(
        "/clientes-em-risco?faixa=HIGH&vendedor=V01&segmento=Instaladora",
      );

      const table = await riskTable();
      expect(
        screen.getByRole("combobox", { name: "Faixa de risco" }),
      ).toHaveDisplayValue("Alto");
      expect(
        screen.getByRole("combobox", { name: "Vendedor" }),
      ).toHaveDisplayValue("Patrícia Lins (V01)");
      expect(
        screen.getByRole("combobox", { name: "Segmento" }),
      ).toHaveDisplayValue("Instaladora");
      await waitFor(() =>
        expect(shownCustomers(table)).toEqual(["Instaladora Garanhuns Ltda"]),
      );
      expect(calls()).toContainEqual({
        band: "HIGH",
        sellerCode: "V01",
        segment: "Instaladora",
      });
    });
  },
);

describe("F27 / US-027 empty results and failures", { timeout: 15_000 }, () => {
  it("says nobody is at risk when the API returns no customers", async () => {
    items = [];
    renderPortal("/clientes-em-risco");

    expect(
      await screen.findByText("Nenhum cliente em risco no momento."),
    ).toBeVisible();
  });

  it("says nothing matches the filters", async () => {
    renderPortal("/clientes-em-risco?vendedor=V01&segmento=Varejo");

    expect(
      await screen.findByText("Nenhum cliente encontrado com esses filtros."),
    ).toBeVisible();
  });

  it("offers Tentar de novo when the list fails and lists after the retry", async () => {
    failNextList = true;
    const { user } = renderPortal("/clientes-em-risco");

    expect(
      await screen.findByText(
        "Não foi possível carregar os clientes em risco.",
      ),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(shownCustomers(await riskTable())).toHaveLength(3);
  });

  it("returns to sign-in without the failure message when the session expired", async () => {
    let expiredCalls = 0;
    server.use(
      http.get(`${API}/churn-risks`, () => {
        expiredCalls += 1;
        return HttpResponse.json({ status: 401 }, { status: 401 });
      }),
    );
    const { router } = renderPortal("/clientes-em-risco");

    await waitFor(() => expect(router.state.location.pathname).toBe("/entrar"));
    expect(expiredCalls).toBeGreaterThan(0);
    expect(
      screen.queryByText("Não foi possível carregar os clientes em risco."),
    ).toBeNull();
  });
});

describe(
  "F27 / US-027 manager records a contact from the list",
  { timeout: 15_000 },
  () => {
    async function openContact(customerName: string) {
      const rendered = renderPortal("/clientes-em-risco");
      const table = await riskTable();
      await rendered.user.click(
        within(rowOf(table, customerName)).getByRole("button", {
          name: `Marcar contato com ${customerName}`,
        }),
      );
      const dialog = await screen.findByRole("dialog", {
        name: "Marcar contato",
      });
      return { ...rendered, dialog };
    }

    it("records a contact with a note and shows it on the item", async () => {
      const { user, dialog } = await openContact("Construtora Atlântico Ltda");

      await user.type(
        within(dialog).getByRole("textbox", { name: "Nota (opcional)" }),
        "Ligou, vai comprar na semana que vem",
      );
      await user.click(
        within(dialog).getByRole("button", { name: "Registrar contato" }),
      );

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() =>
        expect(
          rowOf(
            screen.getByRole("table", { name: "Clientes em risco" }),
            "Construtora Atlântico Ltda",
          ),
        ).toHaveTextContent("06/12/2026 às 14:30 · Marina Costa"),
      );
      expect(
        rowOf(
          screen.getByRole("table", { name: "Clientes em risco" }),
          "Construtora Atlântico Ltda",
        ),
      ).toHaveTextContent("Ligou, vai comprar na semana que vem");
      expect(contactCalls).toEqual([
        {
          code: "C0040",
          body: { note: "Ligou, vai comprar na semana que vem" },
        },
      ]);
    });

    it("records a contact without a note", async () => {
      const { user, dialog } = await openContact("Eletro Recife Ltda");

      await user.click(
        within(dialog).getByRole("button", { name: "Registrar contato" }),
      );

      await waitFor(() =>
        expect(
          rowOf(
            screen.getByRole("table", { name: "Clientes em risco" }),
            "Eletro Recife Ltda",
          ),
        ).toHaveTextContent("06/12/2026 às 14:30 · Marina Costa"),
      );
      expect(contactCalls).toEqual([{ code: "C0025", body: { note: null } }]);
    });

    it("does not send a note over 500 characters and explains the limit", async () => {
      const { user, dialog } = await openContact("Eletro Recife Ltda");

      await user.click(
        within(dialog).getByRole("textbox", { name: "Nota (opcional)" }),
      );
      await user.paste("a".repeat(501));
      await user.click(
        within(dialog).getByRole("button", { name: "Registrar contato" }),
      );

      expect(
        within(dialog).getByText("A nota pode ter até 500 caracteres."),
      ).toBeVisible();
      expect(contactCalls).toHaveLength(0);
      expect(
        screen.getByRole("dialog", { name: "Marcar contato" }),
      ).toBeVisible();
    });

    it("keeps the note and never shows the API text when the contact fails", async () => {
      contactFailure = 500;
      const { user, dialog } = await openContact("Eletro Recife Ltda");

      const note = within(dialog).getByRole("textbox", {
        name: "Nota (opcional)",
      });
      await user.type(note, "Ligou");
      await user.click(
        within(dialog).getByRole("button", { name: "Registrar contato" }),
      );

      expect(
        await within(dialog).findByText(
          "Não foi possível registrar o contato. Tente de novo.",
        ),
      ).toBeVisible();
      expect(note).toHaveValue("Ligou");
      expect(screen.queryByText(/was not found/)).toBeNull();
    });

    it("says the customer is no longer available on not found", async () => {
      contactFailure = 404;
      const { user, dialog } = await openContact("Eletro Recife Ltda");

      await user.click(
        within(dialog).getByRole("button", { name: "Registrar contato" }),
      );

      expect(
        await within(dialog).findByText(
          "Este cliente não está mais disponível para você.",
        ),
      ).toBeVisible();
    });

    it("shows finance every field and no Marcar contato", async () => {
      renderPortal("/clientes-em-risco", "finance");

      const table = await riskTable();
      expect(rowOf(table, "Instaladora Garanhuns Ltda")).toHaveTextContent(
        "04/12/2026 às 14:30 · Patrícia Lins",
      );
      expect(
        screen.queryAllByRole("button", { name: /Marcar contato/ }),
      ).toEqual([]);
    });
  },
);

describe(
  "F27 / US-004 churn risk in the customer record",
  { timeout: 15_000 },
  () => {
    const riskBlock = () =>
      screen.findByRole("region", { name: "Risco de deixar de comprar" });

    it("shows the band, the reason, and the calculation date of a high risk", async () => {
      renderPortal("/clientes/C0016", "seller");

      const block = await riskBlock();
      expect(block).toHaveTextContent("Alto");
      expect(block).toHaveTextContent("Sem compras há 120 dias");
      expect(block).toHaveTextContent("Calculado em 01/12/2026");
    });

    it("shows a low risk too", async () => {
      renderPortal("/clientes/C0050", "seller");

      const block = await riskBlock();
      expect(block).toHaveTextContent("Baixo");
      expect(block).toHaveTextContent("Compras regulares");
      expect(block).toHaveTextContent("Calculado em 01/12/2026");
    });

    it("shows no risk block without a calculation", async () => {
      renderPortal("/clientes/C0030", "seller");

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Comercial Sem Cálculo Ltda",
        }),
      ).toBeVisible();
      expect(
        screen.queryByRole("region", { name: "Risco de deixar de comprar" }),
      ).toBeNull();
    });

    it("shows the risk a refreshed record carries", async () => {
      const { user } = renderPortal("/clientes/C0030", "seller");

      await screen.findByRole("heading", {
        level: 1,
        name: "Comercial Sem Cálculo Ltda",
      });
      await user.click(screen.getByRole("button", { name: "Atualizar" }));

      const block = await riskBlock();
      expect(block).toHaveTextContent("Alto");
      expect(block).toHaveTextContent("Sem compras há 120 dias");
    });

    it("lets the seller record a contact and confirms its date and time", async () => {
      const { user } = renderPortal("/clientes/C0016", "seller");

      const block = await riskBlock();
      await user.click(
        within(block).getByRole("button", { name: "Marcar contato" }),
      );
      const dialog = await screen.findByRole("dialog", {
        name: "Marcar contato",
      });
      await user.type(
        within(dialog).getByRole("textbox", { name: "Nota (opcional)" }),
        "Ligou",
      );
      await user.click(
        within(dialog).getByRole("button", { name: "Registrar contato" }),
      );

      expect(
        await within(block).findByText(
          "Contato registrado em 06/12/2026 às 14:30.",
        ),
      ).toBeVisible();
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(contactCalls).toEqual([
        { code: "C0016", body: { note: "Ligou" } },
      ]);
    });

    it("shows the seller the same failure message as the list", async () => {
      contactFailure = 500;
      const { user } = renderPortal("/clientes/C0016", "seller");

      const block = await riskBlock();
      await user.click(
        within(block).getByRole("button", { name: "Marcar contato" }),
      );
      const dialog = await screen.findByRole("dialog", {
        name: "Marcar contato",
      });
      await user.click(
        within(dialog).getByRole("button", { name: "Registrar contato" }),
      );

      expect(
        await within(dialog).findByText(
          "Não foi possível registrar o contato. Tente de novo.",
        ),
      ).toBeVisible();
      expect(within(block).queryByText(/Contato registrado/)).toBeNull();
    });

    it.each(["manager", "finance"] as const)(
      "shows %s the risk without Marcar contato",
      async (actor) => {
        renderPortal("/clientes/C0016", actor);

        const block = await riskBlock();
        expect(block).toHaveTextContent("Alto");
        expect(block).toHaveTextContent("Sem compras há 120 dias");
        expect(block).toHaveTextContent("Calculado em 01/12/2026");
        expect(
          within(block).queryByRole("button", { name: "Marcar contato" }),
        ).toBeNull();
      },
    );
  },
);
