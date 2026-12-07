import { QueryClientProvider } from "@tanstack/react-query";
import {
  configure,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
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

const users = {
  manager: { id: 3, name: "Fernanda", email: "f@x.test", role: "MANAGER" },
  seller: { id: 1, name: "Patrícia Lins", email: "p@x.test", role: "SELLER" },
} as const;
type Actor = keyof typeof users;

const contract = (
  number: string,
  customerCode: string,
  customerName: string,
  endDate: string,
  noticeDeadline: string,
  status: string,
) => ({
  id: Number(number.replace(/\D/g, "")),
  number,
  customerCode,
  customerName,
  startDate: "2025-11-01",
  endDate,
  noticeDays: 30,
  noticeDeadline,
  status,
  autoRenewal: false,
  paymentTermDays: [30, 60],
  minimumMonthlyVolumeCents: 5_000_000,
  hasAmendment: false,
  documentId: null,
  createdBy: { id: 3, name: "Fernanda" },
  createdAt: "2026-12-03T15:00:00.000Z",
});

/** The 6 sample contracts as the API lists them on 2026-12-03 (answer key). */
const samples = [
  contract(
    "CF-2025-011",
    "CLI-BELO",
    "Materiais Belo Jardim Ltda",
    "2026-10-31",
    "2026-10-01",
    "EXPIRED",
  ),
  contract(
    "CF-2025-014",
    "CLI-MARACATU",
    "Construtora Maracatu Ltda",
    "2026-11-30",
    "2026-10-31",
    "EXPIRED",
  ),
  contract(
    "CF-2025-019",
    "CLI-IPOJUCA",
    "Construções Ipojuca Ltda",
    "2026-12-09",
    "2026-11-24",
    "NOTICE_OVERDUE",
  ),
  contract(
    "CF-2026-002",
    "CLI-SOBRAL",
    "Construções Sobral S.A.",
    "2027-01-14",
    "2026-12-15",
    "NOTICE_DUE",
  ),
  contract(
    "CF-2026-005",
    "CLI-PALMARES",
    "Serviços Elétricos Palmares Ltda",
    "2027-02-28",
    "2026-12-30",
    "NOTICE_DUE",
  ),
  contract(
    "CF-2025-016",
    "CLI-SURUBIM",
    "Comercial Surubim Ltda",
    "2027-05-15",
    "2027-04-15",
    "ON_TIME",
  ),
];

const synced = {
  lastSuccessAt: "2026-12-03T15:00:00.000Z",
  lastAttemptAt: "2026-12-03T15:00:00.000Z",
  lastResult: "SUCCESS",
};

beforeAll(() => configure({ asyncUtilTimeout: 5_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

let contractCalls: URLSearchParams[] = [];
let stored = samples;
let answer: "list" | "fail-once" | "forbidden" | "slow" | "invalid" = "list";

beforeEach(() => {
  contractCalls = [];
  stored = samples;
  answer = "list";
  server.use(
    http.get(`${API}/auth/me`, ({ request }) => {
      const actor = request.headers
        .get("Authorization")
        ?.replace("Bearer token-", "");
      const user = users[actor as Actor];
      return user
        ? HttpResponse.json(user)
        : HttpResponse.json({ status: 401 }, { status: 401 });
    }),
    http.get(`${API}/sync/status`, () =>
      HttpResponse.json({
        customers: synced,
        products: synced,
        receivables: synced,
      }),
    ),
    http.get(`${API}/contracts`, async ({ request }) => {
      const params = new URL(request.url).searchParams;
      contractCalls.push(params);
      if (answer === "slow") await delay("infinite");
      if (answer === "forbidden")
        return HttpResponse.json(
          { status: 403, detail: "Você não tem acesso a esta página" },
          { status: 403 },
        );
      if (answer === "invalid")
        return HttpResponse.json({ items: [{ id: "x", status: "LATE" }] });
      if (answer === "fail-once") {
        answer = "list";
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      const status = params.get("status");
      const customerCode = params.get("customerCode");
      return HttpResponse.json({
        items: stored.filter(
          (item) =>
            (status === null || item.status === status) &&
            (customerCode === null || item.customerCode === customerCode),
        ),
      });
    }),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

/** jsdom has no layout; this simulates a screen at least 1024 px wide. */
function useWideScreen() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(min-width: 1024px)",
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

function renderContracts(path = "/contratos", actor: Actor = "manager") {
  setSessionToken(`token-${actor}`);
  const client = createBrowserApiClient({ baseUrl: API });
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={client}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
  return { router, view, user: userEvent.setup() };
}

/** The contract records on screen (table rows or cards), in order. */
async function records() {
  const list = await screen.findByRole("list", { name: "Contratos" });
  return within(list).getAllByRole("listitem");
}

describe(
  "F21 / US-021 the manager sees every contract",
  { timeout: 15_000 },
  () => {
    it("shows the contracts in the API order with customer, number, dates, and state", async () => {
      stored = [samples[0], samples[3]].filter((item) => item !== undefined);
      renderContracts();

      const [first, second] = await records();
      expect(first).toBeDefined();
      expect(second).toBeDefined();
      const one = within(first as HTMLElement);
      expect(one.getByText("Materiais Belo Jardim Ltda")).toBeInTheDocument();
      expect(one.getByText("CLI-BELO")).toBeInTheDocument();
      expect(one.getByText("CF-2025-011")).toBeInTheDocument();
      expect(one.getByText("31/10/2026")).toBeInTheDocument();
      expect(one.getByText("01/10/2026")).toBeInTheDocument();
      expect(one.getByText("Vencido")).toBeInTheDocument();
      const two = within(second as HTMLElement);
      expect(two.getByText("Construções Sobral S.A.")).toBeInTheDocument();
      expect(two.getByText("CLI-SOBRAL")).toBeInTheDocument();
      expect(two.getByText("14/01/2027")).toBeInTheDocument();
      expect(two.getByText("15/12/2026")).toBeInTheDocument();
      expect(two.getByText("Avisar até 15/12/2026")).toBeInTheDocument();
      expect(contractCalls[0]?.toString()).toBe("");
    });

    it("labels each field of a card on a phone", async () => {
      stored = samples.slice(0, 1);
      renderContracts();

      const [card] = await records();
      const fields = within(card as HTMLElement);
      for (const label of ["Cliente", "Número", "Término", "Prazo de aviso"])
        expect(fields.getByText(label)).toBeInTheDocument();
    });

    it("shows a table with column headers on a wide screen", async () => {
      useWideScreen();
      stored = samples.slice(0, 1);
      renderContracts();

      const table = await screen.findByRole("table", { name: "Contratos" });
      expect(
        within(table)
          .getAllByRole("columnheader")
          .map((header) => header.textContent),
      ).toEqual(["Cliente", "Número", "Término", "Prazo de aviso", "Situação"]);
      expect(within(table).getByText("Vencido")).toBeInTheDocument();
    });

    it("shows the 6 sample contracts with the answer-key states, in order", async () => {
      renderContracts();

      const shown = (await records()).map((record) => {
        const number = samples.find(({ number: n }) =>
          within(record).queryByText(n),
        )?.number;
        return [number, record.textContent ?? ""];
      });
      expect(shown.map(([number]) => number)).toEqual([
        "CF-2025-011",
        "CF-2025-014",
        "CF-2025-019",
        "CF-2026-002",
        "CF-2026-005",
        "CF-2025-016",
      ]);
      const expected = [
        "Vencido",
        "Vencido",
        "Prazo de aviso vencido",
        "Avisar até 15/12/2026",
        "Avisar até 30/12/2026",
        "Em dia",
      ];
      shown.forEach(([, text], index) =>
        expect(text).toContain(expected[index]),
      );
    });
  },
);

describe(
  "F21 / US-021 the manager filters contracts",
  { timeout: 15_000 },
  () => {
    it("asks the API for the chosen state and keeps it in the address", async () => {
      const { router, user } = renderContracts();
      await records();

      await user.selectOptions(
        screen.getByRole("combobox", { name: "Situação" }),
        "EXPIRED",
      );

      await waitFor(() =>
        expect(router.state.location.search).toBe("?situacao=EXPIRED"),
      );
      await waitFor(() =>
        expect(contractCalls.at(-1)?.get("status")).toBe("EXPIRED"),
      );
      await waitFor(async () => expect(await records()).toHaveLength(2));
    });

    it("keeps the state filter after a reload", async () => {
      renderContracts("/contratos?situacao=EXPIRED");

      expect(await records()).toHaveLength(2);
      expect(screen.getByRole("combobox", { name: "Situação" })).toHaveValue(
        "EXPIRED",
      );
      expect(
        contractCalls.some((call) => call.get("status") === "EXPIRED"),
      ).toBe(true);
    });

    it("offers the customers with a contract and asks the API for the chosen one", async () => {
      const { router, user } = renderContracts();
      await records();

      const customer = screen.getByRole("combobox", { name: "Cliente" });
      expect(
        within(customer)
          .getAllByRole("option")
          .map((option) => option.textContent),
      ).toEqual([
        "Todos",
        "Comercial Surubim Ltda (CLI-SURUBIM)",
        "Construções Ipojuca Ltda (CLI-IPOJUCA)",
        "Construções Sobral S.A. (CLI-SOBRAL)",
        "Construtora Maracatu Ltda (CLI-MARACATU)",
        "Materiais Belo Jardim Ltda (CLI-BELO)",
        "Serviços Elétricos Palmares Ltda (CLI-PALMARES)",
      ]);
      await user.selectOptions(customer, "CLI-SOBRAL");

      await waitFor(() =>
        expect(router.state.location.search).toBe("?cliente=CLI-SOBRAL"),
      );
      await waitFor(() =>
        expect(contractCalls.at(-1)?.get("customerCode")).toBe("CLI-SOBRAL"),
      );
      await waitFor(async () => expect(await records()).toHaveLength(1));
    });

    it("treats an unknown state in the address as all", async () => {
      renderContracts("/contratos?situacao=LATE");

      expect(await records()).toHaveLength(6);
      expect(contractCalls.every((call) => !call.has("status"))).toBe(true);
    });

    it("says no contract matches the filters and keeps them available", async () => {
      renderContracts("/contratos?situacao=ON_TIME&cliente=CLI-BELO");

      expect(
        await screen.findByText("Nenhum contrato com esses filtros"),
      ).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Situação" })).toBeEnabled();
      expect(screen.getByRole("combobox", { name: "Cliente" })).toBeEnabled();
    });
  },
);

describe("F21 / US-021 contracts page states", { timeout: 15_000 }, () => {
  it("says the contracts are loading", async () => {
    answer = "slow";
    renderContracts();

    expect(
      await screen.findByText("Carregando contratos…"),
    ).toBeInTheDocument();
  });

  it("says no contract is saved", async () => {
    stored = [];
    renderContracts();

    expect(
      await screen.findByText("Nenhum contrato salvo"),
    ).toBeInTheDocument();
  });

  it("treats an answer outside the contract as a failure", async () => {
    answer = "invalid";
    renderContracts();

    expect(
      await screen.findByText("Não foi possível carregar os contratos."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Contratos" })).toBeNull();
  });

  it("offers a retry when the request fails", async () => {
    answer = "fail-once";
    const { user } = renderContracts();

    expect(
      await screen.findByText("Não foi possível carregar os contratos."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await records()).toHaveLength(6);
  });

  it("refuses a seller without asking the API", async () => {
    renderContracts("/contratos", "seller");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(contractCalls).toEqual([]);
  });

  it("shows the access message when the API answers 403", async () => {
    answer = "forbidden";
    renderContracts();

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(contractCalls).toHaveLength(1);
  });
});
