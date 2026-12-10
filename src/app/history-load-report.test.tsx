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

// F12 (US-012, task #32): the administrator reads the history load report.
// MSW answers the backend contract of `f12-history-load-report`; fictional data.

const API = "http://localhost:3001";

const users = {
  admin: { id: 9, name: "Ana Admin", email: "a@x.test", role: "ADMIN" },
  manager: { id: 3, name: "Fernanda", email: "f@x.test", role: "MANAGER" },
  seller: { id: 1, name: "Patrícia Lins", email: "p@x.test", role: "SELLER" },
} as const;
type Actor = keyof typeof users;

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
          treatment: "DISCARDED",
          reason: "blank_row",
          reasonLabel: "Linha em branco",
          count: 6,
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
        {
          treatment: "DISCARDED",
          reason: "reversed_receivable",
          reasonLabel: "Título estornado",
          count: 18,
        },
      ],
    },
  ],
};

const issue = (id: number, rowNumber: number, overrides = {}) => ({
  id,
  file: "RECEIVABLES",
  rowNumber,
  treatment: "PENDING",
  reason: "customer_not_in_erp",
  reasonLabel: "Cliente não está no ERP",
  originalValue: `C99${String(id).padStart(2, "0")}`,
  correctedValue: null,
  rawRow: null,
  ...overrides,
});

/** F12 #33: the whole titulos.csv line of a pending receivable. */
const TASK_LINE =
  "894010;C9999;40480;3/3;100,00;02/01/2025;01/04/2025;;Em aberto";

let reportAnswer: "report" | "empty" | "forbidden" | "fail-once" = "report";
let issueCalls: URLSearchParams[] = [];
let totalIssues = 3;
let issuesFailOnce = false;

beforeAll(() => configure({ asyncUtilTimeout: 5_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

beforeEach(() => {
  reportAnswer = "report";
  issueCalls = [];
  totalIssues = 3;
  issuesFailOnce = false;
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
        customers: {
          lastSuccessAt: null,
          lastAttemptAt: null,
          lastResult: null,
        },
        products: {
          lastSuccessAt: null,
          lastAttemptAt: null,
          lastResult: null,
        },
        receivables: {
          lastSuccessAt: null,
          lastAttemptAt: null,
          lastResult: null,
        },
      }),
    ),
    http.get(`${API}/history-load/report`, () => {
      if (reportAnswer === "forbidden")
        return HttpResponse.json(
          { status: 403, detail: "Você não tem acesso a esta página" },
          { status: 403 },
        );
      if (reportAnswer === "fail-once") {
        reportAnswer = "report";
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      return HttpResponse.json(
        reportAnswer === "empty" ? { files: [] } : report,
      );
    }),
    http.get(`${API}/history-load/issues`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      issueCalls.push(params);
      if (issuesFailOnce) {
        issuesFailOnce = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      const page = Number(params.get("page") ?? "1");
      const first = (page - 1) * 50;
      const count = Math.max(0, Math.min(50, totalIssues - first));
      return HttpResponse.json({
        items: Array.from({ length: count }, (_, index) =>
          issue(first + index + 1, 10 + first + index, {
            ...(first + index === 0
              ? { originalValue: "C9901", correctedValue: null }
              : {}),
            ...(first + index === 1
              ? { originalValue: "C9999", rawRow: TASK_LINE }
              : {}),
          }),
        ),
        page,
        pageSize: 50,
        total: totalIssues,
      });
    }),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
});

function renderPortal(path = "/admin/carga", actor: Actor = "admin") {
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

/** The value shown for a count label inside a file block. */
function countOf(block: HTMLElement, label: string) {
  const term = within(block).getByText(label, { selector: "dt" });
  return term.nextElementSibling?.textContent;
}

describe(
  "F12 / US-012 access to Carga do histórico (RN-16)",
  { timeout: 15_000 },
  () => {
    it("offers Carga do histórico in the administrator's menu", async () => {
      const { user } = renderPortal("/admin");

      const menu = await screen.findByRole("navigation", {
        name: "Menu principal",
      });
      await user.click(
        within(menu).getByRole("link", { name: "Carga do histórico" }),
      );

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Carga do histórico",
        }),
      ).toBeInTheDocument();
    });

    it("marks only Carga do histórico as the current page", async () => {
      renderPortal();

      const menu = await screen.findByRole("navigation", {
        name: "Menu principal",
      });
      expect(
        within(menu).getByRole("link", { name: "Carga do histórico" }),
      ).toHaveAttribute("aria-current", "page");
      expect(
        within(menu).getByRole("link", { name: "Administração" }),
      ).not.toHaveAttribute("aria-current");
    });

    it.each(["manager", "seller"] as const)(
      "tells %s there is no access",
      async (actor) => {
        renderPortal("/admin/carga", actor);

        expect(
          await screen.findByText("Você não tem acesso a esta página"),
        ).toBeInTheDocument();
        expect(
          screen.queryByRole("region", { name: "titulos.csv" }),
        ).not.toBeInTheDocument();
      },
    );

    it("shows no access when the API answers 403", async () => {
      reportAnswer = "forbidden";
      renderPortal();

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
    });
  },
);

describe("F12 / US-012 one block per file", { timeout: 15_000 }, () => {
  it("shows the counts and the problems by kind of each file", async () => {
    renderPortal();

    const customers = await screen.findByRole("region", {
      name: "Clientes - Comercial.xlsx",
    });
    expect(countOf(customers, "Lidas")).toBe("120");
    expect(countOf(customers, "Carregadas")).toBe("112");
    expect(countOf(customers, "Corrigidas")).toBe("9");
    expect(countOf(customers, "Descartadas")).toBe("6");
    expect(countOf(customers, "Pendentes")).toBe("2");
    expect(customers).toHaveTextContent("Última carga em 28/11/2026 às 10:00");
    expect(
      screen.getByRole("region", {
        name: "Pedidos 2025-2026 - Comercial.xlsx",
      }),
    ).toBeInTheDocument();

    const problems = within(customers).getByRole("list", {
      name: "Problemas de Clientes - Comercial.xlsx",
    });
    const [first, second, third] = within(problems).getAllByRole("listitem");
    expect(first).toHaveTextContent("Nenhum ou mais de um cliente no ERP");
    expect(first).toHaveTextContent("Pendente");
    expect(first).toHaveTextContent("2");
    expect(second).toHaveTextContent("Descartada");
    expect(third).toHaveTextContent("Corrigida");
  });

  it("shows the result of each file's latest run in Portuguese", async () => {
    const [customers, orders, receivables] = report.files;
    server.use(
      http.get(`${API}/history-load/report`, () =>
        HttpResponse.json({
          files: [
            customers,
            { ...orders, result: "FAILURE" },
            { ...receivables, result: "RUNNING", finishedAt: null },
          ],
        }),
      ),
    );
    renderPortal();

    expect(
      await screen.findByRole("region", { name: "Clientes - Comercial.xlsx" }),
    ).toHaveTextContent("Última carga em 28/11/2026 às 10:00 · Concluída");
    expect(
      screen.getByRole("region", {
        name: "Pedidos 2025-2026 - Comercial.xlsx",
      }),
    ).toHaveTextContent("Última carga em 28/11/2026 às 10:00 · Falhou");
    expect(
      screen.getByRole("region", { name: "titulos.csv" }),
    ).toHaveTextContent("Última carga em 28/11/2026 às 10:00 · Em andamento");
    expect(screen.queryByText(/FAILURE|RUNNING|SUCCESS/)).toBeNull();
  });

  it("says the load has not run, and how to run it", async () => {
    reportAnswer = "empty";
    renderPortal();

    expect(
      await screen.findByText("A carga do histórico ainda não rodou"),
    ).toBeInTheDocument();
    expect(screen.getByText("pnpm load:history")).toBeInTheDocument();
  });

  it("offers a retry when the report fails", async () => {
    reportAnswer = "fail-once";
    const { user } = renderPortal();

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await screen.findByRole("region", { name: "titulos.csv" }),
    ).toBeInTheDocument();
  });
});

describe("F12 / US-012 the issue list", { timeout: 15_000 }, () => {
  it("lists the issues and keeps the filters in the address", async () => {
    const { router, user } = renderPortal();

    const list = await screen.findByRole("list", {
      name: "Problemas da carga",
    });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Arquivo" }),
      "RECEIVABLES",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Tratamento" }),
      "PENDING",
    );

    await waitFor(() =>
      expect(issueCalls.at(-1)?.get("treatment")).toBe("PENDING"),
    );
    expect(issueCalls.at(-1)?.get("file")).toBe("RECEIVABLES");
    expect(router.state.location.search).toContain("arquivo=RECEIVABLES");
    expect(router.state.location.search).toContain("tratamento=PENDING");
  });

  it("says when no issue matches the filters", async () => {
    totalIssues = 0;
    renderPortal("/admin/carga?arquivo=ORDERS&tratamento=PENDING");

    expect(
      await screen.findByText("Nenhum problema com esses filtros"),
    ).toBeInTheDocument();
  });

  it("offers a retry when the issue list fails", async () => {
    issuesFailOnce = true;
    const { user } = renderPortal();

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    const list = await screen.findByRole("list", {
      name: "Problemas da carga",
    });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
  });

  it("labels the fields of each issue card", async () => {
    renderPortal();

    const list = await screen.findByRole("list", {
      name: "Problemas da carga",
    });
    for (const card of within(list).getAllByRole("listitem"))
      expect(
        within(card)
          .getAllByRole("term")
          .map((term) => term.textContent),
      ).toEqual(["Arquivo", "Linha", "Motivo", "Tratamento"]);
  });

  it("reads the filters from the address", async () => {
    renderPortal("/admin/carga?arquivo=CUSTOMERS&motivo=blank_row&pagina=2");

    await waitFor(() => expect(issueCalls.length).toBeGreaterThan(0));
    const call = issueCalls.at(-1);
    expect(call?.get("file")).toBe("CUSTOMERS");
    expect(call?.get("reason")).toBe("blank_row");
    expect(call?.get("page")).toBe("2");
  });

  it("filters the list by a problem chosen in a file block", async () => {
    const { router, user } = renderPortal();

    const receivables = await screen.findByRole("region", {
      name: "titulos.csv",
    });
    await user.click(
      within(receivables).getByRole("button", {
        name: "Ver Título estornado",
      }),
    );

    await waitFor(() =>
      expect(issueCalls.at(-1)?.get("reason")).toBe("reversed_receivable"),
    );
    expect(issueCalls.at(-1)?.get("file")).toBe("RECEIVABLES");
    expect(issueCalls.at(-1)?.get("treatment")).toBe("DISCARDED");
    expect(router.state.location.search).toContain(
      "motivo=reversed_receivable",
    );
  });

  it("pages by 50", async () => {
    totalIssues = 60;
    const { user } = renderPortal();

    const list = await screen.findByRole("list", {
      name: "Problemas da carga",
    });
    expect(within(list).getAllByRole("listitem")).toHaveLength(50);
    expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Próxima" }));

    expect(await screen.findByText("Página 2 de 2")).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("list", { name: "Problemas da carga" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(10);
  });

  it("opens an issue with its row, reason, and original value", async () => {
    const { user } = renderPortal();

    await user.click(
      await screen.findByRole("button", {
        name: "Abrir linha 10 de titulos.csv",
      }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Linha 10 de titulos.csv",
    });
    expect(dialog).toHaveTextContent("Cliente não está no ERP");
    expect(dialog).toHaveTextContent("Pendente");
    expect(within(dialog).getByText("Valor original")).toBeInTheDocument();
    expect(dialog).toHaveTextContent("C9901");
    expect(dialog).toHaveTextContent("Não registrado");
    // F12 #33: an issue stored without its row keeps the #32 field.
    expect(within(dialog).queryByText("Linha original")).toBeNull();
  });

  it("opens a pending issue with its whole original line instead of the field value (F12 #33)", async () => {
    const { user } = renderPortal();

    await user.click(
      await screen.findByRole("button", {
        name: "Abrir linha 11 de titulos.csv",
      }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Linha 11 de titulos.csv",
    });
    expect(within(dialog).getByText("Linha original")).toBeInTheDocument();
    const line = within(dialog).getByText(TASK_LINE);
    // The line wraps between its fields, not inside a date or an amount.
    expect(line.querySelectorAll("wbr")).toHaveLength(
      TASK_LINE.split(";").length - 1,
    );
    expect(dialog).toHaveTextContent("Cliente não está no ERP");
    expect(within(dialog).queryByText("Valor original")).toBeNull();
  });
});
