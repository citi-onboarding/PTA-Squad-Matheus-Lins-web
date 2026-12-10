import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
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

const seller = {
  id: 1,
  name: "Patrícia Lins",
  email: "p@x.test",
  role: "SELLER",
};
const synced = {
  lastSuccessAt: "2026-12-02T15:00:00.000Z",
  lastAttemptAt: "2026-12-02T15:00:00.000Z",
  lastResult: "SUCCESS",
};

/** The active catalog the fake API searches. */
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
];

/** The customer's available limit the fake API answers; a test may change it. */
let available = 250_000;
const SAVED_AT = "2026-12-02T15:08:00.000Z";
const CHANGED_AT = "2026-12-02T15:10:00.000Z";

type Line = { productCode: string; quantity: number };
type StoredOrder = {
  id: number;
  customerCode: string;
  status: string;
  lines: Line[];
  updatedAt: string;
  /** What the API reports; a portfolio order of someone else is false (F09). */
  canEdit?: boolean;
};

/** What the fake backend answers for a stored order (backend PR #13 rules). */
function detail(order: StoredOrder) {
  const items = order.lines.map((line) => {
    const product = catalog.find((p) => p.code === line.productCode) ?? {
      code: line.productCode,
      description: `Produto ${line.productCode}`,
      unit: "UN",
      listPriceCents: 100,
    };
    return {
      productCode: line.productCode,
      description: product.description,
      unit: product.unit,
      quantity: line.quantity,
      unitPriceCents: product.listPriceCents,
      subtotalCents: product.listPriceCents * line.quantity,
    };
  });
  const totalCents = items.reduce((sum, item) => sum + item.subtotalCents, 0);
  return {
    id: order.id,
    customerCode: order.customerCode,
    status: order.status,
    items,
    totalCents,
    availableLimitCents: available,
    excessCents: Math.max(0, totalCents - available),
    updatedAt: order.updatedAt,
    canEdit: order.canEdit ?? true,
  };
}

let orders: Map<number, StoredOrder>;
let itemCalls: string[];
/** Product codes of the quantity changes, in the order the API received them. */
let patchedCodes: string[];
/** Holds the next quantity change until the test releases it. */
let holdNextPatch: Promise<void> | null;
/** Holds the next add until the test releases it. */
let holdNextPost: Promise<void> | null;
let orderReads: number;
/** Make the next open (POST /orders) or read (GET /orders/:id) answer 500. */
let failNextOpen: boolean;
let failNextRead: boolean;
/** Makes the next item change fail this way, then clears itself. */
let failNextChange: "network" | 400 | 409 | 422 | 401 | null;

function storeOrder(order: Partial<StoredOrder> & { lines: Line[] }) {
  const stored: StoredOrder = {
    id: 42,
    customerCode: "C0016",
    status: "DRAFT",
    updatedAt: SAVED_AT,
    ...order,
  };
  orders.set(stored.id, stored);
  return stored;
}

/** Applies an item change like the backend: a CREDIT_BLOCKED order returns to DRAFT. */
function changed(order: StoredOrder) {
  order.status = "DRAFT";
  order.updatedAt = CHANGED_AT;
  return HttpResponse.json(detail(order));
}

function failure() {
  const kind = failNextChange;
  failNextChange = null;
  if (kind === null) return null;
  if (kind === "network") return HttpResponse.error();
  return HttpResponse.json({ status: kind }, { status: kind });
}

beforeAll(() => configure({ asyncUtilTimeout: 5_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

beforeEach(() => {
  orders = new Map();
  itemCalls = [];
  patchedCodes = [];
  holdNextPatch = null;
  holdNextPost = null;
  orderReads = 0;
  failNextOpen = false;
  failNextRead = false;
  available = 250_000;
  failNextChange = null;
  server.use(
    http.get(`${API}/auth/me`, ({ request }) =>
      request.headers.get("Authorization") === "Bearer token-seller"
        ? HttpResponse.json(seller)
        : HttpResponse.json({ status: 401 }, { status: 401 }),
    ),
    http.get(`${API}/sync/status`, () =>
      HttpResponse.json({
        customers: synced,
        products: synced,
        receivables: synced,
      }),
    ),
    http.get(`${API}/customers/:code`, ({ params }) =>
      HttpResponse.json({
        code: params.code,
        legalName:
          params.code === "C0016"
            ? "Instaladora Garanhuns Ltda"
            : "Outro Cliente Ltda",
        cnpj: "46042350000111",
        city: "Garanhuns",
        state: "PE",
        sellerCode: "Patrícia Lins",
        status: "ACTIVE",
        availableLimitCents: available,
      }),
    ),
    http.get(`${API}/customers`, () => HttpResponse.json({ items: [] })),
    http.get(`${API}/products`, ({ request }) => {
      const q = (
        new URL(request.url).searchParams.get("q") ?? ""
      ).toLowerCase();
      return HttpResponse.json({
        items: catalog.filter(
          (p) =>
            p.description.toLowerCase().includes(q) ||
            p.code.toLowerCase().includes(q),
        ),
      });
    }),
    http.post(`${API}/orders`, async ({ request }) => {
      if (failNextOpen) {
        failNextOpen = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      const { customerCode } = (await request.json()) as {
        customerCode: string;
      };
      if (customerCode === "C0020")
        return HttpResponse.json({ status: 422 }, { status: 422 });
      if (customerCode === "C0099")
        return HttpResponse.json({ status: 403 }, { status: 403 });
      if (customerCode === "C9999")
        return HttpResponse.json({ status: 404 }, { status: 404 });
      const open = [...orders.values()].find(
        (o) =>
          o.customerCode === customerCode &&
          ["DRAFT", "CREDIT_BLOCKED"].includes(o.status),
      );
      if (open) return HttpResponse.json(detail(open));
      return HttpResponse.json(
        detail(storeOrder({ customerCode, lines: [] })),
        { status: 201 },
      );
    }),
    http.get(`${API}/orders/:id`, ({ params }) => {
      orderReads += 1;
      if (failNextRead) {
        failNextRead = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      const id = Number(params.id);
      if (id === 44) return HttpResponse.json({ status: 403 }, { status: 403 });
      const order = orders.get(id);
      return order
        ? HttpResponse.json(detail(order))
        : HttpResponse.json({ status: 404 }, { status: 404 });
    }),
    http.post(`${API}/orders/:id/items`, async ({ params, request }) => {
      itemCalls.push("POST");
      if (holdNextPost) {
        const held = holdNextPost;
        holdNextPost = null;
        await held;
      }
      const failed = failure();
      if (failed) return failed;
      const order = orders.get(Number(params.id));
      if (!order) return HttpResponse.json({ status: 404 }, { status: 404 });
      const { productCode, quantity } = (await request.json()) as Line;
      const line = order.lines.find((l) => l.productCode === productCode);
      if (line) line.quantity += quantity;
      else order.lines.push({ productCode, quantity });
      return changed(order);
    }),
    http.patch(`${API}/orders/:id/items/:code`, async ({ params, request }) => {
      itemCalls.push("PATCH");
      patchedCodes.push(String(params.code));
      if (holdNextPatch) {
        const held = holdNextPatch;
        holdNextPatch = null;
        await held;
      }
      const failed = failure();
      if (failed) return failed;
      const order = orders.get(Number(params.id));
      const line = order?.lines.find((l) => l.productCode === params.code);
      if (!order || !line)
        return HttpResponse.json({ status: 404 }, { status: 404 });
      line.quantity = ((await request.json()) as { quantity: number }).quantity;
      return changed(order);
    }),
    http.delete(`${API}/orders/:id/items/:code`, ({ params }) => {
      itemCalls.push("DELETE");
      const failed = failure();
      if (failed) return failed;
      const order = orders.get(Number(params.id));
      if (!order) return HttpResponse.json({ status: 404 }, { status: 404 });
      order.lines = order.lines.filter((l) => l.productCode !== params.code);
      return changed(order);
    }),
    http.post(
      `${API}/auth/logout`,
      () => new HttpResponse(null, { status: 204 }),
    ),
  );
});

afterEach(() => {
  onlineManager.setOnline(true);
  clearSessionToken();
  sessionStorage.clear();
});

function renderPortal(path: string) {
  setSessionToken("token-seller");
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

async function openOrder(lines: Line[] = [], status = "DRAFT") {
  storeOrder({ lines, status });
  const view = renderPortal("/pedidos/42");
  await screen.findByText(/^(Rascunho|Pedido) #42/);
  return view;
}

const quantityField = (code: string) =>
  screen.getByRole("textbox", { name: `Quantidade de ${code}` });

async function setQuantity(
  user: ReturnType<typeof userEvent.setup>,
  code: string,
  value: string,
) {
  const field = quantityField(code);
  await user.clear(field);
  await user.type(field, value);
  await user.tab();
}

async function addByEnter(
  user: ReturnType<typeof userEvent.setup>,
  term: string,
) {
  const search = screen.getByRole("searchbox", { name: "Adicionar produto" });
  await user.type(search, term);
  await screen.findByRole("list", { name: "Produtos encontrados" });
  await user.keyboard("{Enter}");
}

const limitBox = () => screen.getByRole("region", { name: "Limite do pedido" });

describe(
  "F05 / US-005 opening the new order screen",
  { timeout: 15_000 },
  () => {
    it("creates the draft of an active customer and moves to its address", async () => {
      const { router } = renderPortal("/pedidos/novo?cliente=C0016");

      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/pedidos/42"),
      );
      expect(
        await screen.findByRole("heading", { name: "Itens do pedido (0/50)" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 1, name: "Novo pedido" }),
      ).toBeInTheDocument();
      expect(
        await screen.findByText(/Instaladora Garanhuns Ltda/),
      ).toBeInTheDocument();
      expect(screen.getAllByText(/C0016/).length).toBeGreaterThan(0);
    });

    it("resumes the draft with its saved items", async () => {
      await openOrder([{ productCode: "P0101", quantity: 3 }]);

      expect(quantityField("P0101")).toHaveValue("3");
    });

    it("asks for a customer when none is chosen", async () => {
      renderPortal("/pedidos/novo");

      expect(
        await screen.findByText(
          "Escolha um cliente na busca para começar um pedido.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Ir para a busca de clientes" }),
      ).toHaveAttribute("href", "/clientes");
    });

    it.each([
      [
        "C0020",
        "Este cliente não está ativo: novos pedidos não são permitidos.",
      ],
      ["C0099", "Você não tem acesso a este cliente"],
      ["C9999", "Cliente não encontrado"],
    ])("explains why the order of %s cannot open", async (code, message) => {
      renderPortal(`/pedidos/novo?cliente=${code}`);

      expect(await screen.findByText(message)).toBeInTheDocument();
    });

    it("opens an order the user may read but not edit as read-only (F09)", async () => {
      storeOrder({
        id: 45,
        status: "DRAFT",
        canEdit: false,
        lines: [{ productCode: "P0101", quantity: 3 }],
      });
      renderPortal("/pedidos/45");

      expect(
        await screen.findByText(
          "Você pode ver este pedido, mas só quem o criou ou a gerência pode alterá-lo.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("searchbox", { name: "Adicionar produto" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("textbox", { name: "Quantidade de P0101" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Ver detalhes do pedido" }),
      ).toHaveAttribute("href", "/pedidos/45/detalhes");
    });

    it("shows an order already sent as not editable", async () => {
      storeOrder({
        id: 43,
        status: "SENT_TO_ERP",
        lines: [{ productCode: "P0101", quantity: 3 }],
      });
      renderPortal("/pedidos/43");

      expect(
        await screen.findByText(
          "Este pedido não está mais em rascunho e não pode ser alterado.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("searchbox", { name: "Adicionar produto" }),
      ).toBeNull();
      expect(
        screen.queryByRole("textbox", { name: "Quantidade de P0101" }),
      ).toBeNull();
    });

    it.each([
      [44, "Você não tem acesso a este pedido"],
      [45, "Pedido não encontrado"],
    ])("explains why order %i cannot open", async (id, message) => {
      renderPortal(`/pedidos/${id}`);

      expect(await screen.findByText(message)).toBeInTheDocument();
    });

    it.each(["abc", "0"])(
      "shows /pedidos/%s as not found without asking the API",
      async (id) => {
        renderPortal(`/pedidos/${id}`);

        expect(
          await screen.findByText("Pedido não encontrado"),
        ).toBeInTheDocument();
        expect(orderReads).toBe(0);
      },
    );

    it("shows the customer name loading and then unavailable, keeping the order usable", async () => {
      server.use(
        http.get(`${API}/customers/:code`, async () => {
          await new Promise((resolve) => setTimeout(resolve, 300));
          return HttpResponse.json({ status: 500 }, { status: 500 });
        }),
      );
      await openOrder();

      expect(screen.getByText(/Carregando cliente…/)).toBeInTheDocument();
      expect(
        await screen.findByText("Não foi possível carregar o nome do cliente."),
      ).toBeInTheDocument();
      expect(screen.getAllByText(/C0016/).length).toBeGreaterThan(0);
      expect(
        screen.getByRole("searchbox", { name: "Adicionar produto" }),
      ).toBeInTheDocument();
    });

    it("does not move a seller who left before the order opened", async () => {
      server.use(
        http.post(`${API}/orders`, async () => {
          await new Promise((resolve) => setTimeout(resolve, 300));
          return HttpResponse.json(detail(storeOrder({ lines: [] })), {
            status: 201,
          });
        }),
      );
      const { router } = renderPortal("/pedidos/novo?cliente=C0016");
      await screen.findByText("Carregando…");

      await router.navigate("/clientes");
      await new Promise((resolve) => setTimeout(resolve, 700));

      expect(router.state.location.pathname).toBe("/clientes");
    });

    it("retries opening the order after a server error", async () => {
      failNextOpen = true;
      const { router, user } = renderPortal("/pedidos/novo?cliente=C0016");

      expect(
        await screen.findByText("Não foi possível abrir o pedido."),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/pedidos/42"),
      );
      expect(
        await screen.findByRole("heading", { name: "Itens do pedido (0/50)" }),
      ).toBeInTheDocument();
    });

    it("retries loading the order after a server error", async () => {
      storeOrder({ lines: [{ productCode: "P0101", quantity: 3 }] });
      failNextRead = true;
      const { user } = renderPortal("/pedidos/42");

      expect(
        await screen.findByText("Não foi possível carregar o pedido."),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

      await waitFor(() => expect(quantityField("P0101")).toHaveValue("3"));
    });
  },
);

describe("F05 / US-005 draft save time", { timeout: 15_000 }, () => {
  it("shows when the draft was saved", async () => {
    await openOrder();

    expect(
      screen.getByText("Rascunho #42 salvo automaticamente às 12:08"),
    ).toBeInTheDocument();
  });
});

describe("F05 / US-005 / RN-04 product search", { timeout: 15_000 }, () => {
  it("shows active products with code, description, unit, and price", async () => {
    const { user } = await openOrder();

    await user.type(
      screen.getByRole("searchbox", { name: "Adicionar produto" }),
      "cabo flex",
    );

    const results = await screen.findByRole("list", {
      name: "Produtos encontrados",
    });
    const first = within(results).getAllByRole("listitem")[0] as HTMLElement;
    expect(within(first).getByText("P0101")).toBeInTheDocument();
    expect(within(first).getByText("Cabo flexível 2,5 mm")).toBeInTheDocument();
    expect(within(first).getByText("RL")).toBeInTheDocument();
    expect(within(first).getByText(money(18_990))).toBeInTheDocument();
    expect(
      within(first).getByRole("button", { name: "Adicionar P0101" }),
    ).toBeInTheDocument();
  });

  it("adds the first result with Enter and keeps typing in the search", async () => {
    const { user } = await openOrder();

    await addByEnter(user, "cabo flex");

    await waitFor(() => expect(quantityField("P0101")).toHaveValue("1"));
    const search = screen.getByRole("searchbox", { name: "Adicionar produto" });
    expect(search).toHaveValue("");
    expect(search).toHaveFocus();
    expect(itemCalls).toEqual(["POST"]);
  });

  it("adds a result of the text typed now when Enter comes before the new results", async () => {
    const { user } = await openOrder();
    const search = screen.getByRole("searchbox", { name: "Adicionar produto" });
    await user.type(search, "cabo");
    await screen.findByRole("list", { name: "Produtos encontrados" });

    await user.clear(search);
    await user.type(search, "disjuntor{Enter}");

    await waitFor(() => expect(quantityField("P0303")).toHaveValue("1"));
    expect(
      screen.queryByRole("textbox", { name: "Quantidade de P0101" }),
    ).toBeNull();
  });

  it("adds once when Enter is pressed twice while the results arrive", async () => {
    server.use(
      http.get(`${API}/products`, async ({ request }) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const q = (
          new URL(request.url).searchParams.get("q") ?? ""
        ).toLowerCase();
        return HttpResponse.json({
          items: catalog.filter((p) => p.description.toLowerCase().includes(q)),
        });
      }),
    );
    const { user } = await openOrder();

    await user.type(
      screen.getByRole("searchbox", { name: "Adicionar produto" }),
      "disjuntor{Enter}{Enter}",
    );

    await waitFor(() => expect(quantityField("P0303")).toHaveValue("1"));
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(itemCalls).toEqual(["POST"]);
    expect(quantityField("P0303")).toHaveValue("1");
  });

  it("drops an Enter that waits when the text changes, keeping what was typed", async () => {
    server.use(
      http.get(`${API}/products`, async ({ request }) => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const q = (
          new URL(request.url).searchParams.get("q") ?? ""
        ).toLowerCase();
        return HttpResponse.json({
          items: catalog.filter((p) => p.description.toLowerCase().includes(q)),
        });
      }),
    );
    const { user } = await openOrder();
    const search = screen.getByRole("searchbox", { name: "Adicionar produto" });

    await user.type(search, "cabo{Enter}");
    await user.clear(search);
    await user.type(search, "disj");
    await new Promise((resolve) => setTimeout(resolve, 900));

    expect(itemCalls).toEqual([]);
    expect(search).toHaveValue("disj");
  });

  it("drops an Enter that waits when the seller leaves the screen", async () => {
    server.use(
      http.get(`${API}/products`, async ({ request }) => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const q = (
          new URL(request.url).searchParams.get("q") ?? ""
        ).toLowerCase();
        return HttpResponse.json({
          items: catalog.filter((p) => p.description.toLowerCase().includes(q)),
        });
      }),
    );
    const { router, user } = await openOrder();

    await user.type(
      screen.getByRole("searchbox", { name: "Adicionar produto" }),
      "cabo{Enter}",
    );
    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/clientes/C0016"),
    );
    await new Promise((resolve) => setTimeout(resolve, 800));

    expect(itemCalls).toEqual([]);
  });

  it("keeps at most 100 characters in the search, the limit of the API", async () => {
    const { user } = await openOrder();
    const search = screen.getByRole("searchbox", { name: "Adicionar produto" });

    await user.click(search);
    await user.paste("a".repeat(101));

    expect(search).toHaveValue("a".repeat(100));
  });

  it("says when no active product matches", async () => {
    const { user } = await openOrder();

    await user.type(
      screen.getByRole("searchbox", { name: "Adicionar produto" }),
      "xyz",
    );

    expect(
      await screen.findByText("Nenhum produto ativo encontrado."),
    ).toBeInTheDocument();
  });

  it("says while the product search runs", async () => {
    server.use(
      http.get(`${API}/products`, async () => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        return HttpResponse.json({ items: [] });
      }),
    );
    const { user } = await openOrder();

    await user.type(
      screen.getByRole("searchbox", { name: "Adicionar produto" }),
      "cabo",
    );

    expect(await screen.findByText("Buscando produtos…")).toBeInTheDocument();
  });

  it.each([
    ["answers 500", () => HttpResponse.json({ status: 500 }, { status: 500 })],
    ["fails on the network", () => HttpResponse.error()],
  ])(
    "explains when the product search %s and keeps the order",
    async (_case, reply) => {
      server.use(http.get(`${API}/products`, reply));
      const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);

      await user.type(
        screen.getByRole("searchbox", { name: "Adicionar produto" }),
        "cabo",
      );

      expect(
        await screen.findByText(
          "Não foi possível buscar produtos. Tente de novo.",
        ),
      ).toBeInTheDocument();
      expect(quantityField("P0101")).toHaveValue("3");
    },
  );
});

describe("F05 / US-005 / RN-06 editing the items", { timeout: 15_000 }, () => {
  it("sums a repeated product on its line", async () => {
    const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);

    await addByEnter(user, "cabo flex");

    expect(
      await screen.findByText("P0101 já estava no pedido: quantidade somada"),
    ).toBeInTheDocument();
    expect(quantityField("P0101")).toHaveValue("4");
    expect(
      screen.getAllByRole("textbox", { name: /^Quantidade de/ }),
    ).toHaveLength(1);
  });

  it("saves a quantity change and updates the totals and the save time", async () => {
    const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);

    await setQuantity(user, "P0101", "10");

    expect(
      await screen.findByText("Rascunho #42 salvo automaticamente às 12:10"),
    ).toBeInTheDocument();
    expect(itemCalls).toEqual(["PATCH"]);
    expect(screen.getAllByText(money(189_900)).length).toBeGreaterThan(1);
    expect(within(limitBox()).getByText(money(60_100))).toBeInTheDocument();
  });

  it.each(["0", "10000", "2,5"])(
    "does not send the quantity %s and explains the rule",
    async (value) => {
      const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);

      await setQuantity(user, "P0101", value);

      expect(
        await screen.findByText("Use um número inteiro de 1 a 9999"),
      ).toBeInTheDocument();
      expect(itemCalls).toEqual([]);
    },
  );

  it("removes an item", async () => {
    const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);

    await user.click(screen.getByRole("button", { name: "Remover P0101" }));

    expect(
      await screen.findByRole("heading", { name: "Itens do pedido (0/50)" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "Quantidade de P0101" }),
    ).toBeNull();
  });

  it("refuses a 51st item without sending it", async () => {
    const fifty = Array.from({ length: 50 }, (_, i) => ({
      productCode: `X${String(i).padStart(3, "0")}`,
      quantity: 1,
    }));
    const { user } = await openOrder(fifty);
    expect(
      screen.getByRole("heading", { name: "Itens do pedido (50/50)" }),
    ).toBeInTheDocument();

    await addByEnter(user, "cabo flex");

    expect(
      await screen.findByText("Um pedido tem no máximo 50 itens"),
    ).toBeInTheDocument();
    expect(itemCalls).toEqual([]);
  });

  it("counts a new product still waiting toward the 50 items", async () => {
    const fortyNine = Array.from({ length: 49 }, (_, i) => ({
      productCode: `X${String(i).padStart(3, "0")}`,
      quantity: 1,
    }));
    const { user } = await openOrder(fortyNine);
    let release: () => void = () => undefined;
    holdNextPost = new Promise((resolve) => {
      release = resolve;
    });

    await addByEnter(user, "cabo flex");
    await addByEnter(user, "disjuntor");

    expect(
      await screen.findByText("Um pedido tem no máximo 50 itens"),
    ).toBeInTheDocument();
    release();
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Itens do pedido (50/50)" }),
      ).toBeInTheDocument(),
    );
    expect(itemCalls).toEqual(["POST"]);
  });

  it("sends the changes of one order in the order they were made", async () => {
    const { user } = await openOrder([
      { productCode: "P0101", quantity: 3 },
      { productCode: "P0303", quantity: 1 },
    ]);
    let release: () => void = () => undefined;
    holdNextPatch = new Promise((resolve) => {
      release = resolve;
    });

    await setQuantity(user, "P0101", "10");
    await setQuantity(user, "P0303", "5");
    // The second change waits for the first answer.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(patchedCodes).toEqual(["P0101"]);

    release();

    await waitFor(() => expect(patchedCodes).toEqual(["P0101", "P0303"]));
    await waitFor(() =>
      expect(within(limitBox()).getByText(money(212_850))).toBeInTheDocument(),
    );
    expect(quantityField("P0101")).toHaveValue("10");
    expect(quantityField("P0303")).toHaveValue("5");
  });

  it("keeps what is typed in a line while another line's change is answered", async () => {
    const { user } = await openOrder([
      { productCode: "P0101", quantity: 3 },
      { productCode: "P0303", quantity: 1 },
    ]);
    let release: () => void = () => undefined;
    holdNextPatch = new Promise((resolve) => {
      release = resolve;
    });

    await setQuantity(user, "P0101", "10");
    await user.clear(quantityField("P0303"));
    await user.type(quantityField("P0303"), "5");
    release();
    // The answer for P0101 arrives while 5 is still being typed in P0303.
    await waitFor(() =>
      expect(within(limitBox()).getByText(money(194_490))).toBeInTheDocument(),
    );
    expect(quantityField("P0303")).toHaveValue("5");

    await user.keyboard("{Enter}");

    await waitFor(() => expect(patchedCodes).toEqual(["P0101", "P0303"]));
    await waitFor(() =>
      expect(within(limitBox()).getByText(money(212_850))).toBeInTheDocument(),
    );
  });

  it("sends a quantity once when Enter is followed by leaving the field", async () => {
    const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);
    let release: () => void = () => undefined;
    holdNextPatch = new Promise((resolve) => {
      release = resolve;
    });

    await user.clear(quantityField("P0101"));
    await user.type(quantityField("P0101"), "10{Enter}");
    await user.tab();
    release();

    await waitFor(() =>
      expect(within(limitBox()).getByText(money(189_900))).toBeInTheDocument(),
    );
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(patchedCodes).toEqual(["P0101"]);
  });

  it("sends the saved quantity again when the seller goes back to it before the answer", async () => {
    const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);
    let release: () => void = () => undefined;
    holdNextPatch = new Promise((resolve) => {
      release = resolve;
    });

    await setQuantity(user, "P0101", "10");
    await setQuantity(user, "P0101", "3");
    release();

    await waitFor(() => expect(patchedCodes).toEqual(["P0101", "P0101"]));
    await waitFor(() =>
      expect(within(limitBox()).getByText(money(56_970))).toBeInTheDocument(),
    );
    expect(quantityField("P0101")).toHaveValue("3");
  });

  it("shows the sum notice when the same product is added twice in a row", async () => {
    const { user } = await openOrder();
    let release: () => void = () => undefined;
    holdNextPost = new Promise((resolve) => {
      release = resolve;
    });

    await addByEnter(user, "cabo flex");
    await addByEnter(user, "cabo flex");
    release();

    await waitFor(() => expect(quantityField("P0101")).toHaveValue("2"));
    expect(
      await screen.findByText("P0101 já estava no pedido: quantidade somada"),
    ).toBeInTheDocument();
  });

  it("lets the seller dismiss the sum notice", async () => {
    const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);
    await addByEnter(user, "cabo flex");
    await screen.findByText("P0101 já estava no pedido: quantidade somada");

    await user.click(screen.getByRole("button", { name: "Dispensar aviso" }));

    expect(
      screen.queryByText("P0101 já estava no pedido: quantidade somada"),
    ).toBeNull();
  });
});

describe("F05 / US-005 / RN-01 total and limit", { timeout: 15_000 }, () => {
  it("shows the available limit, the total, the available after the order, and the usage", async () => {
    await openOrder([{ productCode: "P0101", quantity: 10 }]);

    const box = limitBox();
    expect(within(box).getByText("Limite disponível")).toBeInTheDocument();
    expect(within(box).getByText(money(250_000))).toBeInTheDocument();
    expect(within(box).getByText("Total do pedido")).toBeInTheDocument();
    expect(within(box).getByText(money(189_900))).toBeInTheDocument();
    expect(
      within(box).getByText("Disponível após o pedido"),
    ).toBeInTheDocument();
    expect(within(box).getByText(money(60_100))).toBeInTheDocument();
    expect(within(box).getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "76",
    );
  });

  it("keeps the whole limit summary in the footer, with a negative available highlighted", async () => {
    await openOrder([{ productCode: "P0101", quantity: 15 }]);

    const footer = within(
      screen.getByRole("region", { name: "Resumo do pedido" }),
    );
    expect(footer.getByText("Limite disponível")).toBeInTheDocument();
    expect(footer.getByText(money(250_000))).toBeInTheDocument();
    expect(footer.getByText("Total do pedido")).toBeInTheDocument();
    expect(footer.getByText(money(284_850))).toBeInTheDocument();
    expect(footer.getByText("Disponível após o pedido")).toBeInTheDocument();
    expect(footer.getByText(money(-34_850))).toHaveClass("text-error");
    expect(footer.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });

  it("says there is no available limit and fills the bar", async () => {
    available = 0;
    await openOrder([{ productCode: "P0101", quantity: 1 }]);

    const box = limitBox();
    expect(within(box).getByText("Sem limite disponível")).toBeInTheDocument();
    expect(within(box).getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });
});

describe("F06 / US-006 / RN-03 limit block", { timeout: 15_000 }, () => {
  it("blocks the order when a change pushes the total over the limit", async () => {
    const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);

    await setQuantity(user, "P0101", "15");

    expect(
      await screen.findByText(`Passou ${money(34_850)} do limite disponível`),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Envio indisponível: o total passou do limite disponível.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the block as a credit restriction, not an error (DESIGN.md: Bloqueado por crédito → warning)", async () => {
    await openOrder([{ productCode: "P0101", quantity: 15 }]);

    const block = screen
      .getByText(`Passou ${money(34_850)} do limite disponível`)
      .closest('[role="status"]');
    expect(block).toHaveClass("bg-warning-surface", "text-warning");
  });

  it("draws the usage bars with the 8 px progress-track token", async () => {
    await openOrder([{ productCode: "P0101", quantity: 3 }]);

    for (const bar of screen.getAllByRole("progressbar"))
      expect(bar).toHaveClass("h-2");
  });

  it("clears the block when the total is back within the limit", async () => {
    const { user } = await openOrder([{ productCode: "P0101", quantity: 15 }]);
    expect(
      screen.getByText(`Passou ${money(34_850)} do limite disponível`),
    ).toBeInTheDocument();

    await setQuantity(user, "P0101", "10");

    await waitFor(() =>
      expect(screen.queryByText(/do limite disponível$/)).toBeNull(),
    );
    expect(screen.queryByText(/^Envio indisponível/)).toBeNull();
  });

  it("opens a credit-blocked order with the block and returns it to draft on a change", async () => {
    storeOrder({
      status: "CREDIT_BLOCKED",
      lines: [{ productCode: "P0101", quantity: 15 }],
    });
    const { user } = renderPortal("/pedidos/novo?cliente=C0016");

    expect(
      await screen.findByText(/^Pedido #42 bloqueado por limite/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Passou ${money(34_850)} do limite disponível`),
    ).toBeInTheDocument();
    expect(within(limitBox()).getByText(money(250_000))).toBeInTheDocument();
    expect(within(limitBox()).getByText(money(284_850))).toBeInTheDocument();

    await setQuantity(user, "P0101", "10");

    expect(
      await screen.findByText(/^Rascunho #42 salvo automaticamente/),
    ).toBeInTheDocument();
  });
});

describe("F05 / US-005 failed changes", { timeout: 15_000 }, () => {
  it("keeps the saved order when a change fails on the network", async () => {
    const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);
    failNextChange = "network";

    await setQuantity(user, "P0101", "10");

    expect(
      await screen.findByText(
        "Não foi possível salvar a alteração. Confira a conexão e tente de novo.",
      ),
    ).toBeInTheDocument();
    expect(quantityField("P0101")).toHaveValue("3");
    expect(within(limitBox()).getByText(money(56_970))).toBeInTheDocument();
  });

  it("explains a change made while the device is offline instead of waiting", async () => {
    const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);
    onlineManager.setOnline(false);
    failNextChange = "network";

    await setQuantity(user, "P0101", "10");

    expect(
      await screen.findByText(
        "Não foi possível salvar a alteração. Confira a conexão e tente de novo.",
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(quantityField("P0101")).toHaveValue("3"));
  });

  it("explains a failed change while another change waits in the queue", async () => {
    const { user } = await openOrder([
      { productCode: "P0101", quantity: 3 },
      { productCode: "P0303", quantity: 1 },
    ]);
    let release: () => void = () => undefined;
    holdNextPatch = new Promise((resolve) => {
      release = resolve;
    });
    failNextChange = "network";

    await setQuantity(user, "P0101", "10");
    await setQuantity(user, "P0303", "5");
    release();

    expect(
      await screen.findByText(
        "Não foi possível salvar a alteração. Confira a conexão e tente de novo.",
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(quantityField("P0303")).toHaveValue("5"));
    expect(quantityField("P0101")).toHaveValue("3");
  });

  it.each([
    [400, "A quantidade de uma linha vai até 9999."],
    [409, "Este pedido não está mais em rascunho e não pode ser alterado."],
    [
      422,
      "O pedido não aceitou a alteração. Confira se o cliente e o produto continuam ativos e se o pedido tem menos de 50 itens.",
    ],
  ] as const)(
    "keeps the saved order and explains a %i",
    async (status, message) => {
      const { user } = await openOrder([{ productCode: "P0101", quantity: 3 }]);
      failNextChange = status;

      await addByEnter(user, "cabo flex");

      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(quantityField("P0101")).toHaveValue("3");
    },
  );

  it("returns to sign-in when a change answers 401 (backend ADR 0005)", async () => {
    const { router, user } = await openOrder([
      { productCode: "P0101", quantity: 3 },
    ]);
    failNextChange = 401;

    await setQuantity(user, "P0101", "10");

    await waitFor(() => expect(router.state.location.pathname).toBe("/entrar"));
  });
});

describe("F05 / US-005 leaving the draft", { timeout: 15_000 }, () => {
  it("returns to the customer record and keeps the draft", async () => {
    const { router, user } = await openOrder([
      { productCode: "P0101", quantity: 3 },
    ]);

    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/clientes/C0016"),
    );
    await router.navigate("/pedidos/42");
    await waitFor(() => expect(quantityField("P0101")).toHaveValue("3"));
  });

  it("leaves only after a change still waiting is saved", async () => {
    const { router, user } = await openOrder([
      { productCode: "P0101", quantity: 3 },
    ]);
    let release: () => void = () => undefined;
    holdNextPatch = new Promise((resolve) => {
      release = resolve;
    });

    await user.clear(quantityField("P0101"));
    await user.type(quantityField("P0101"), "10");
    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );

    expect(router.state.location.pathname).toBe("/pedidos/42");
    expect(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    ).toHaveAttribute("aria-busy", "true");
    release();

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/clientes/C0016"),
    );
    expect(orders.get(42)?.lines).toEqual([
      { productCode: "P0101", quantity: 10 },
    ]);
  });

  it("stays with the message when a change waiting at leave fails", async () => {
    const { router, user } = await openOrder([
      { productCode: "P0101", quantity: 3 },
    ]);
    let release: () => void = () => undefined;
    holdNextPatch = new Promise((resolve) => {
      release = resolve;
    });
    failNextChange = "network";

    await user.clear(quantityField("P0101"));
    await user.type(quantityField("P0101"), "10");
    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );
    release();

    expect(
      await screen.findByText(
        "Não foi possível salvar a alteração. Confira a conexão e tente de novo.",
      ),
    ).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(router.state.location.pathname).toBe("/pedidos/42");
  });
});

// Task #38 (F08, RN-12): cancelling the draft from the order builder.
describe(
  "Task #38 cancelling the draft from the builder",
  { timeout: 15_000 },
  () => {
    it("cancels without a reason and opens the order detail as Cancelado", async () => {
      const cancelBodies: unknown[] = [];
      server.use(
        http.post(`${API}/orders/:id/cancel`, async ({ params, request }) => {
          cancelBodies.push(await request.json());
          const order = orders.get(Number(params.id));
          if (!order)
            return HttpResponse.json({ status: 404 }, { status: 404 });
          order.status = "CANCELLED";
          return HttpResponse.json(detail(order));
        }),
        // The order detail reads the tracking fields the builder does not need.
        http.get(`${API}/orders/:id`, ({ params }) => {
          const order = orders.get(Number(params.id));
          if (!order)
            return HttpResponse.json({ status: 404 }, { status: 404 });
          return HttpResponse.json({
            ...detail(order),
            customerName: "Instaladora Garanhuns Ltda",
            source: "PORTAL",
            erpOrderNumber: null,
            createdAt: order.updatedAt,
            createdBy: { id: 1, name: "Patrícia Lins" },
          });
        }),
        http.get(`${API}/orders/:id/history`, () =>
          HttpResponse.json({
            items: [
              {
                from: "DRAFT",
                to: "CANCELLED",
                at: "2026-12-10T13:00:00.000Z",
                user: { id: 1, name: "Patrícia Lins" },
                note: null,
              },
            ],
          }),
        ),
      );
      const { router, user } = await openOrder();

      await user.click(screen.getByRole("button", { name: "Cancelar pedido" }));
      const dialog = await screen.findByRole("dialog");
      await user.click(
        within(dialog).getByRole("button", { name: "Confirmar cancelamento" }),
      );

      await waitFor(() => {
        expect(router.state.location.pathname).toBe("/pedidos/42/detalhes");
      });
      expect(cancelBodies).toEqual([{}]);
      const summary = await screen.findByRole("region", {
        name: "Resumo do pedido",
      });
      expect(await within(summary).findByText("Cancelado")).toBeInTheDocument();
    });
  },
);
