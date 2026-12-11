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
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { routes } from "./router";

const API = "http://localhost:3001";
const BLOCK = "Seus clientes em risco alto";
const EMPTY = "Nenhum cliente da sua carteira está em risco alto.";
const FAILURE = "Não foi possível carregar os clientes em risco.";

const users = {
  seller: { id: 1, name: "Patrícia Lins", email: "p@x.test", role: "SELLER" },
  manager: { id: 3, name: "Marina Costa", email: "m@x.test", role: "MANAGER" },
  finance: { id: 4, name: "Fábio Nunes", email: "f@x.test", role: "FINANCE" },
} as const;
type Actor = keyof typeof users;
type Band = "HIGH" | "MEDIUM" | "LOW";

/** A churn risk item in the #24 shape; 09:00Z is 06:00 on 01/12 in Recife. */
const risk = (
  customerCode: string,
  customerName: string,
  mainReason: string,
  band: Band = "HIGH",
  sellerCode = "V01",
) => ({
  customerCode,
  customerName,
  segment: "Instaladora",
  seller: { code: sellerCode, name: sellerCode === "V01" ? "Patrícia" : null },
  band,
  probability: 0.9,
  mainReason,
  calculatedAt: "2026-12-01T09:00:00.000Z",
  lastPurchaseAt: null,
  revenueLast12MonthsCents: 0,
  lastContact: null,
});
type Item = ReturnType<typeof risk>;

/** Three high-risk customers of V01, highest first, and one of V02. */
const threeHigh: Item[] = [
  risk("C0016", "Instaladora Garanhuns Ltda", "Sem compras há 120 dias"),
  risk("C0025", "Eletro Recife Ltda", "Compras caíram 60% no trimestre"),
  risk("C0040", "Construtora Atlântico Ltda", "Intervalo entre compras dobrou"),
  risk(
    "C0090",
    "Atacado Outra Carteira Ltda",
    "Sem compras há 200 dias",
    "HIGH",
    "V02",
  ),
];

const sevenHigh: Item[] = Array.from({ length: 7 }, (_, index) => {
  const n = index + 1;
  return risk(`C010${String(n)}`, `Cliente Risco ${String(n)} Ltda`, `M${n}`);
});

/** A customer of the portfolio that the search returns. */
const portfolioCustomer = {
  code: "C0500",
  legalName: "Alfa Materiais Elétricos Ltda",
  cnpj: "46042350000111",
  city: "Recife",
  state: "PE",
  sellerCode: "V01",
  status: "ACTIVE",
  availableLimitCents: 100_000,
};

/** Every churn risk the API holds; it answers each user with their portfolio. */
let items: Item[];
/** The band of each churn risk request, in order. */
let bandCalls: (string | null)[];
/** How the churn risk listing answers instead of a list. */
let churnFailure: "http" | "invalid" | null;

const actorOf = (request: Request) =>
  request.headers.get("Authorization")?.replace("Bearer token-", "") as
    Actor | undefined;

// Below the 5 s test timeout, so a missing element fails its query, not the test clock.
beforeAll(() => configure({ asyncUtilTimeout: 3_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

beforeEach(() => {
  items = threeHigh.map((item) => ({ ...item }));
  bandCalls = [];
  churnFailure = null;
  server.use(
    http.get(`${API}/auth/me`, ({ request }) => {
      const actor = actorOf(request);
      return actor && actor in users
        ? HttpResponse.json(users[actor])
        : HttpResponse.json({ status: 401 }, { status: 401 });
    }),
    http.get(`${API}/customers`, () =>
      HttpResponse.json({ items: [portfolioCustomer] }),
    ),
    http.get(`${API}/customers/:code`, () =>
      HttpResponse.json({ status: 404 }, { status: 404 }),
    ),
    http.get(`${API}/churn-risks`, ({ request }) => {
      const band = new URL(request.url).searchParams.get("band");
      bandCalls.push(band);
      if (churnFailure === "http")
        return HttpResponse.json({ status: 500 }, { status: 500 });
      if (churnFailure === "invalid")
        return HttpResponse.json({ items: [{ customerCode: 16 }] });
      // The seller sees only portfolio V01 (RN-08); the others see every one.
      const seller = actorOf(request) === "seller";
      return HttpResponse.json({
        items: items.filter(
          (item) =>
            (band ? item.band === band : item.band !== "LOW") &&
            (!seller || item.seller.code === "V01"),
        ),
      });
    }),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
});

function renderPortal(path: string, actor: Actor = "seller") {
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

const findBlock = () => screen.findByRole("region", { name: BLOCK });

/** The customer names listed in the block, in order. */
const listedNames = (block: HTMLElement) =>
  within(block)
    .getAllByRole("listitem")
    .map(
      (li) =>
        [...threeHigh, ...sevenHigh].find((item) =>
          within(li).queryByText(item.customerName),
        )?.customerName,
    );

/** The search result of the portfolio customer, once loaded. */
const findSearchResult = () =>
  screen.findByRole("link", { name: /Alfa Materiais Elétricos Ltda/ });

describe(
  "F28 / US-028 who sees the high-risk block",
  { timeout: 15_000 },
  () => {
    it("shows the block to the seller above the customer search", async () => {
      renderPortal("/clientes");

      const block = await findBlock();
      const search = screen.getByRole("searchbox", { name: "Buscar cliente" });
      expect(
        block.compareDocumentPosition(search) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("keeps the block while the seller searches", async () => {
      renderPortal("/clientes?q=Alfa");

      expect(await findBlock()).toBeInTheDocument();
      expect(await findSearchResult()).toBeInTheDocument();
    });

    it.each(["manager", "finance"] as const)(
      "shows no block to %s and does not ask for the customers at risk",
      async (actor) => {
        renderPortal("/clientes", actor);

        expect(await findSearchResult()).toBeInTheDocument();
        expect(screen.queryByRole("region", { name: BLOCK })).toBeNull();
        expect(bandCalls).toEqual([]);
      },
    );
  },
);

describe(
  "F28 / US-028 high-risk customers in the block",
  { timeout: 15_000 },
  () => {
    it("lists the three customers with code, band, reason, and date in the API's order", async () => {
      renderPortal("/clientes");

      const block = await findBlock();
      await waitFor(() =>
        expect(listedNames(block)).toEqual([
          "Instaladora Garanhuns Ltda",
          "Eletro Recife Ltda",
          "Construtora Atlântico Ltda",
        ]),
      );
      expect(bandCalls).toEqual(["HIGH"]);
      for (const [index, entry] of threeHigh.slice(0, 3).entries()) {
        const li = within(block).getAllByRole("listitem")[index];
        if (!li) throw new Error(`No item ${String(index)}`);
        expect(
          within(li).getByRole("link", {
            name: new RegExp(entry.customerName),
          }),
        ).toBeInTheDocument();
        expect(within(li).getByText(entry.customerCode)).toBeInTheDocument();
        expect(within(li).getByText("Alto")).toBeInTheDocument();
        expect(within(li).getByText(entry.mainReason)).toBeInTheDocument();
        expect(
          within(li).getByText("Calculado em 01/12/2026"),
        ).toBeInTheDocument();
      }
    });

    it("shows no customer of another portfolio", async () => {
      renderPortal("/clientes");

      const block = await findBlock();
      await within(block).findByText("Instaladora Garanhuns Ltda");
      expect(
        within(block).queryByText("Atacado Outra Carteira Ltda"),
      ).toBeNull();
    });

    it("opens the customer record when the seller chooses a customer", async () => {
      const { router, user } = renderPortal("/clientes");

      const block = await findBlock();
      await user.click(
        await within(block).findByRole("link", { name: /Eletro Recife Ltda/ }),
      );

      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/clientes/C0025"),
      );
    });
  },
);

describe(
  "F28 / US-028 five customers and Ver todos",
  { timeout: 15_000 },
  () => {
    it("shows the first five and Ver todos (7), then all, then five again", async () => {
      items = sevenHigh.map((item) => ({ ...item }));
      const { user } = renderPortal("/clientes");

      const block = await findBlock();
      await waitFor(() =>
        expect(listedNames(block)).toEqual(
          sevenHigh.slice(0, 5).map((item) => item.customerName),
        ),
      );
      const expand = within(block).getByRole("button", {
        name: "Ver todos (7)",
      });
      expect(expand).toHaveAttribute("aria-expanded", "false");

      await user.click(expand);
      expect(listedNames(block)).toEqual(
        sevenHigh.map((item) => item.customerName),
      );
      const collapse = within(block).getByRole("button", {
        name: "Mostrar menos",
      });
      expect(collapse).toHaveAttribute("aria-expanded", "true");

      await user.click(collapse);
      expect(listedNames(block)).toEqual(
        sevenHigh.slice(0, 5).map((item) => item.customerName),
      );
      expect(
        within(block).getByRole("button", { name: "Ver todos (7)" }),
      ).toBeInTheDocument();
    });

    it("offers no control for five customers", async () => {
      items = sevenHigh.slice(0, 5).map((item) => ({ ...item }));
      renderPortal("/clientes");

      const block = await findBlock();
      await waitFor(() => expect(listedNames(block)).toHaveLength(5));
      expect(
        within(block).queryByRole("button", { name: /Ver todos/ }),
      ).toBeNull();
      expect(
        within(block).queryByRole("button", { name: "Mostrar menos" }),
      ).toBeNull();
    });
  },
);

describe(
  "F28 / US-028 no high risk and no calculation",
  { timeout: 15_000 },
  () => {
    it("reads the empty message when the portfolio has a medium customer", async () => {
      items = [risk("C0025", "Eletro Recife Ltda", "Queda", "MEDIUM")];
      renderPortal("/clientes");

      const block = await findBlock();
      expect(await within(block).findByText(EMPTY)).toBeInTheDocument();
      expect(bandCalls).toEqual(["HIGH", "MEDIUM"]);
    });

    it("reads the empty message when the portfolio has only low customers", async () => {
      items = [risk("C0050", "Revenda Boa Vista Ltda", "Regular", "LOW")];
      renderPortal("/clientes");

      const block = await findBlock();
      expect(await within(block).findByText(EMPTY)).toBeInTheDocument();
      expect(bandCalls).toEqual(["HIGH", "MEDIUM", "LOW"]);
    });

    it("shows no block when the three bands are empty, and the search works", async () => {
      items = [];
      renderPortal("/clientes");

      await waitFor(() => expect(bandCalls).toEqual(["HIGH", "MEDIUM", "LOW"]));
      expect(await findSearchResult()).toBeInTheDocument();
      expect(screen.queryByRole("region", { name: BLOCK })).toBeNull();
      expect(screen.queryByText(EMPTY)).toBeNull();
    });
  },
);

describe(
  "F28 / US-028 a failure keeps the search working",
  { timeout: 15_000 },
  () => {
    it("shows the notice with Tentar de novo and the search still answers", async () => {
      churnFailure = "http";
      const { user } = renderPortal("/clientes");

      const block = await findBlock();
      expect(await within(block).findByText(FAILURE)).toBeInTheDocument();
      expect(
        within(block).getByRole("button", { name: "Tentar de novo" }),
      ).toBeInTheDocument();
      expect(within(block).queryByText(/500/)).toBeNull();

      const field = screen.getByRole("searchbox", { name: "Buscar cliente" });
      await user.type(field, "Alfa");
      await user.click(screen.getByRole("button", { name: "Buscar" }));
      expect(await findSearchResult()).toBeInTheDocument();
    });

    it("shows the notice for a response the contract rejects", async () => {
      churnFailure = "invalid";
      renderPortal("/clientes");

      const block = await findBlock();
      expect(await within(block).findByText(FAILURE)).toBeInTheDocument();
    });

    it("shows the notice when a band asked after an empty high band fails", async () => {
      items = [];
      server.use(
        http.get(`${API}/churn-risks`, ({ request }) => {
          const band = new URL(request.url).searchParams.get("band");
          bandCalls.push(band);
          return band === "HIGH"
            ? HttpResponse.json({ items: [] })
            : HttpResponse.json({ status: 500 }, { status: 500 });
        }),
      );
      renderPortal("/clientes");

      const block = await findBlock();
      expect(await within(block).findByText(FAILURE)).toBeInTheDocument();
    });

    it("lists the customers after Tentar de novo", async () => {
      churnFailure = "http";
      const { user } = renderPortal("/clientes");

      const block = await findBlock();
      await within(block).findByText(FAILURE);
      churnFailure = null;
      await user.click(
        within(block).getByRole("button", { name: "Tentar de novo" }),
      );

      expect(
        await within(block).findByText("Instaladora Garanhuns Ltda"),
      ).toBeInTheDocument();
      expect(within(block).queryByText(FAILURE)).toBeNull();
    });
  },
);
