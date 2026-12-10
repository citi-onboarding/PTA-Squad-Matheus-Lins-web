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

const users = {
  manager: {
    id: 3,
    name: "Fernanda Cavalcanti",
    email: "f@x.test",
    role: "MANAGER",
  },
  seller: { id: 1, name: "Patrícia Lins", email: "p@x.test", role: "SELLER" },
} as const;
type Actor = keyof typeof users;

type Notice = {
  contractId: number;
  number: string;
  customerCode: string;
  customerName: string;
  endDate: string;
  noticeDeadline: string;
  status: "NOTICE_DUE" | "NOTICE_OVERDUE";
};

const maracatu: Notice = {
  contractId: 14,
  number: "CF-2025-014",
  customerCode: "CLI-MARACATU",
  customerName: "Construtora Maracatu Ltda",
  endDate: "2027-02-27",
  noticeDeadline: "2026-12-29",
  status: "NOTICE_DUE",
};
const ipojuca: Notice = {
  contractId: 19,
  number: "CF-2025-019",
  customerCode: "CLI-IPOJUCA",
  customerName: "Construções Ipojuca Ltda",
  endDate: "2026-12-31",
  noticeDeadline: "2026-12-01",
  status: "NOTICE_OVERDUE",
};
const sobral: Notice = {
  contractId: 2,
  number: "CF-2026-002",
  customerCode: "CLI-SOBRAL",
  customerName: "Construções Sobral S.A.",
  endDate: "2027-01-14",
  noticeDeadline: "2026-12-15",
  status: "NOTICE_DUE",
};

const synced = {
  lastSuccessAt: "2026-12-09T15:00:00.000Z",
  lastAttemptAt: "2026-12-09T15:00:00.000Z",
  lastResult: "SUCCESS",
};

beforeAll(() => configure({ asyncUtilTimeout: 5_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

let queue: Notice[] = [];
let noticeCalls = 0;
let listAnswer: "list" | "fail-once" | "fail" | "forbidden" = "list";
let handleAnswer: "created" | "conflict" | "error" = "created";
const handledBodies: unknown[] = [];

beforeEach(() => {
  queue = [];
  noticeCalls = 0;
  listAnswer = "list";
  handleAnswer = "created";
  handledBodies.length = 0;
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
    http.get(`${API}/contract-notices`, () => {
      noticeCalls += 1;
      if (listAnswer === "fail-once") {
        listAnswer = "list";
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      if (listAnswer === "fail")
        return HttpResponse.json({ status: 500 }, { status: 500 });
      if (listAnswer === "forbidden")
        return HttpResponse.json(
          { status: 403, detail: "Você não tem acesso a esta página" },
          { status: 403 },
        );
      return HttpResponse.json({ items: queue });
    }),
    http.post(
      `${API}/contract-notices/:contractId/handled`,
      async ({ params, request }) => {
        const text = await request.text();
        handledBodies.push(text === "" ? undefined : JSON.parse(text));
        if (handleAnswer === "conflict")
          return HttpResponse.json(
            {
              status: 409,
              detail: "This notice deadline was already handled.",
            },
            { status: 409 },
          );
        if (handleAnswer === "error")
          return HttpResponse.json({ status: 500 }, { status: 500 });

        queue = queue.filter(
          ({ contractId }) => String(contractId) !== params.contractId,
        );
        return HttpResponse.json(
          {
            handledBy: { id: 3, name: "Fernanda Cavalcanti" },
            handledAt: "2026-12-09T15:00:00.000Z",
          },
          { status: 201 },
        );
      },
    ),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
});

function renderAt(path: string, actor: Actor = "manager") {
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

/** The notice records on screen (the labelled cards list), in order. */
async function records() {
  const list = await screen.findByRole("list", { name: "Avisos de contrato" });
  return within(list).queryAllByRole("listitem");
}

async function recordOf(number: string) {
  const found = (await records()).find((item) =>
    within(item).queryByText(number),
  );
  if (!found) throw new Error(`No record for ${number}`);
  return found;
}

describe(
  "F22 / US-022 notice banner for the manager",
  { timeout: 15_000 },
  () => {
    it("shows one contract in the singular, with a link to the notices page", async () => {
      queue = [maracatu];
      renderAt("/contratos");

      const banner = await screen.findByText("1 contrato precisa de aviso");
      const link = within(
        banner.closest("[role=status]") ?? document.body,
      ).getByRole("link", { name: "Ver avisos" });
      expect(link).toHaveAttribute("href", "/contratos/avisos");
    });

    it("shows several contracts in the plural", async () => {
      queue = [ipojuca, sobral, maracatu];
      renderAt("/contratos");

      expect(
        await screen.findByText("3 contratos precisam de aviso"),
      ).toBeInTheDocument();
    });

    it("shows no banner when the queue is empty", async () => {
      renderAt("/contratos");

      await screen.findByRole("heading", { name: "Contratos", level: 1 });
      await waitFor(() => expect(noticeCalls).toBeGreaterThan(0));
      expect(
        screen.queryByText(/precisa(m)? de aviso/),
      ).not.toBeInTheDocument();
    });

    it("shows no banner when the queue cannot be read", async () => {
      queue = [maracatu];
      listAnswer = "fail";
      renderAt("/contratos");

      await screen.findByRole("heading", { name: "Contratos", level: 1 });
      await waitFor(() => expect(noticeCalls).toBeGreaterThan(0));
      expect(
        screen.queryByText(/precisa(m)? de aviso/),
      ).not.toBeInTheDocument();
    });

    it("never requests the queue for a seller and shows no banner", async () => {
      queue = [maracatu];
      renderAt("/clientes", "seller");

      await screen.findByRole("heading", { level: 1 });
      expect(
        screen.queryByText(/precisa(m)? de aviso/),
      ).not.toBeInTheDocument();
      expect(noticeCalls).toBe(0);
    });
  },
);

describe("F22 / US-022 notices page", { timeout: 15_000 }, () => {
  it("lists each notice with customer, number, deadline and state", async () => {
    queue = [maracatu];
    renderAt("/contratos/avisos");

    expect(
      await screen.findByRole("heading", {
        name: "Avisos de contrato",
        level: 1,
      }),
    ).toBeInTheDocument();
    const record = await recordOf("CF-2025-014");
    expect(
      within(record).getByText("Construtora Maracatu Ltda"),
    ).toBeInTheDocument();
    expect(within(record).getByText("29/12/2026")).toBeInTheDocument();
    expect(
      within(record).getByText("Avisar até 29/12/2026"),
    ).toBeInTheDocument();
  });

  it("keeps the API order and names an overdue notice", async () => {
    queue = [ipojuca, maracatu];
    renderAt("/contratos/avisos");

    const [first, second] = await records();
    expect(first).toHaveTextContent("CF-2025-019");
    expect(second).toHaveTextContent("CF-2025-014");
    expect(
      within(first ?? document.body).getByText("Prazo de aviso vencido"),
    ).toBeInTheDocument();
  });

  it("says when no contract needs a notice", async () => {
    renderAt("/contratos/avisos");

    expect(
      await screen.findByText("Nenhum contrato precisa de aviso agora."),
    ).toBeInTheDocument();
  });

  it("shows an error with a retry that reloads the queue", async () => {
    queue = [maracatu];
    listAnswer = "fail-once";
    const { user } = renderAt("/contratos/avisos");

    expect(
      await screen.findByText("Não foi possível carregar os avisos."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await recordOf("CF-2025-014")).toBeInTheDocument();
  });

  it("shows the access message without a retry when the API refuses the queue", async () => {
    listAnswer = "forbidden";
    renderAt("/contratos/avisos");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Tentar novamente" }),
    ).not.toBeInTheDocument();
  });

  it("denies the page to a seller", async () => {
    renderAt("/contratos/avisos", "seller");

    expect(
      await screen.findByRole("heading", {
        name: "Você não tem acesso a esta página",
      }),
    ).toBeInTheDocument();
    expect(noticeCalls).toBe(0);
  });
});

describe(
  "F22 / US-022 marking a notice as handled",
  { timeout: 15_000 },
  () => {
    it("removes the notice, lowers the banner count and confirms with her name and the date", async () => {
      queue = [sobral, maracatu];
      const { user } = renderAt("/contratos/avisos");
      await screen.findByText("2 contratos precisam de aviso");

      await user.click(
        within(await recordOf("CF-2025-014")).getByRole("button", {
          name: "Marcar como tratado o aviso do contrato CF-2025-014",
        }),
      );
      const dialog = await screen.findByRole("dialog", {
        name: "Marcar aviso como tratado",
      });
      await user.click(
        within(dialog).getByRole("button", { name: "Confirmar" }),
      );

      expect(
        await screen.findByText(
          "Aviso do contrato CF-2025-014 tratado por Fernanda Cavalcanti em 09/12/2026",
        ),
      ).toBeInTheDocument();
      await waitFor(async () =>
        expect(
          (await records()).map((item) => item.textContent),
        ).not.toContainEqual(expect.stringContaining("CF-2025-014")),
      );
      expect(
        await screen.findByText("1 contrato precisa de aviso"),
      ).toBeInTheDocument();
      expect(handledBodies).toEqual([{}]);
    });

    it("sends the note the manager wrote", async () => {
      queue = [maracatu];
      const { user } = renderAt("/contratos/avisos");

      await user.click(
        within(await recordOf("CF-2025-014")).getByRole("button", {
          name: "Marcar como tratado o aviso do contrato CF-2025-014",
        }),
      );
      const dialog = await screen.findByRole("dialog");
      await user.type(
        within(dialog).getByRole("textbox", { name: "Nota (opcional)" }),
        "Liguei para o cliente",
      );
      await user.click(
        within(dialog).getByRole("button", { name: "Confirmar" }),
      );

      await waitFor(() =>
        expect(handledBodies).toEqual([{ note: "Liguei para o cliente" }]),
      );
    });

    it("explains a notice that was already handled and reloads the queue", async () => {
      queue = [maracatu];
      handleAnswer = "conflict";
      const { user } = renderAt("/contratos/avisos");
      await recordOf("CF-2025-014");
      const callsBefore = noticeCalls;

      await user.click(
        within(await recordOf("CF-2025-014")).getByRole("button", {
          name: "Marcar como tratado o aviso do contrato CF-2025-014",
        }),
      );
      await user.click(
        within(await screen.findByRole("dialog")).getByRole("button", {
          name: "Confirmar",
        }),
      );

      expect(
        await screen.findByText("Este aviso já foi tratado ou saiu da fila."),
      ).toBeInTheDocument();
      await waitFor(() => expect(noticeCalls).toBeGreaterThan(callsBefore));
    });

    it("keeps the notice and shows an error when handling fails", async () => {
      queue = [maracatu];
      handleAnswer = "error";
      const { user } = renderAt("/contratos/avisos");

      await user.click(
        within(await recordOf("CF-2025-014")).getByRole("button", {
          name: "Marcar como tratado o aviso do contrato CF-2025-014",
        }),
      );
      const dialog = await screen.findByRole("dialog");
      await user.click(
        within(dialog).getByRole("button", { name: "Confirmar" }),
      );

      expect(
        await within(dialog).findByText(
          "Não foi possível marcar o aviso. Tente novamente.",
        ),
      ).toBeInTheDocument();
      // The open dialog hides the page from assistive technology; close it first.
      await user.keyboard("{Escape}");
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(await recordOf("CF-2025-014")).toBeInTheDocument();
    });

    it("blocks a note over 500 characters", async () => {
      queue = [maracatu];
      const { user } = renderAt("/contratos/avisos");

      await user.click(
        within(await recordOf("CF-2025-014")).getByRole("button", {
          name: "Marcar como tratado o aviso do contrato CF-2025-014",
        }),
      );
      const dialog = await screen.findByRole("dialog");
      await user.click(
        within(dialog).getByRole("textbox", { name: "Nota (opcional)" }),
      );
      await user.paste("a".repeat(501));

      expect(
        within(dialog).getByText("A nota pode ter até 500 caracteres."),
      ).toBeInTheDocument();
      expect(
        within(dialog).getByRole("button", { name: "Confirmar" }),
      ).toBeDisabled();
      expect(handledBodies).toEqual([]);
    });
  },
);
