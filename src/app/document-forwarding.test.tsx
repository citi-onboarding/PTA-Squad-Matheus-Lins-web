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
  seller: { id: 1, name: "Patrícia Lins", email: "p@x.test", role: "SELLER" },
  manager: { id: 3, name: "Marina Costa", email: "m@x.test", role: "MANAGER" },
  finance: { id: 4, name: "Fábio Nunes", email: "f@x.test", role: "FINANCE" },
  admin: { id: 5, name: "Lucas Moura", email: "l@x.test", role: "ADMIN" },
} as const;
type Actor = keyof typeof users;

/** The inbox as the API (F24 #41) returns it; 17:30Z is 14:30 in Recife. */
const inboxItems = [
  {
    id: 12,
    fileName: "reclamacao-entrega.pdf",
    summary:
      "Reclamação de entrega: a entrega de ontem chegou com 3 caixas avariadas.",
    forwardedByName: "Patrícia Lins",
    forwardedAt: "2026-12-06T17:30:00.000Z",
    note: "Ver com a logística.",
  },
  {
    id: 9,
    fileName: "aviso-mudanca.pdf",
    summary: "Aviso de mudança de endereço do cliente.",
    forwardedByName: "Marina Costa",
    forwardedAt: "2026-12-05T12:00:00.000Z",
    note: null,
  },
];

let items: typeof inboxItems;
let failNextInbox: boolean;
let inboxCalls: number;

const actorOf = (request: Request) =>
  request.headers.get("Authorization")?.replace("Bearer token-", "") as
    Actor | undefined;

beforeAll(() => configure({ asyncUtilTimeout: 3_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

beforeEach(() => {
  items = inboxItems.map((item) => ({ ...item }));
  failNextInbox = false;
  inboxCalls = 0;
  server.use(
    http.get(`${API}/auth/me`, ({ request }) => {
      const actor = actorOf(request);
      return actor && actor in users
        ? HttpResponse.json(users[actor])
        : HttpResponse.json({ status: 401 }, { status: 401 });
    }),
    http.get(`${API}/documents/inbox`, () => {
      inboxCalls += 1;
      if (failNextInbox) {
        failNextInbox = false;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }
      return HttpResponse.json({ items });
    }),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
});

function renderPortal(path: string, actor: Actor) {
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

const inboxList = () =>
  screen.findByRole("list", { name: "Documentos recebidos" });

describe(
  "F24 / US-024 Documentos recebidos (RN-08)",
  { timeout: 15_000 },
  () => {
    it("lists every received document with its file, summary, forwarder, date, and note", async () => {
      renderPortal("/documentos/recebidos", "manager");

      const list = await inboxList();
      const [first, second] = within(list).getAllByRole("listitem");

      expect(
        screen.getByRole("heading", { name: "Documentos recebidos" }),
      ).toBeVisible();
      expect(first).toHaveTextContent("reclamacao-entrega.pdf");
      expect(first).toHaveTextContent(
        "Reclamação de entrega: a entrega de ontem chegou com 3 caixas avariadas.",
      );
      expect(first).toHaveTextContent(
        "Encaminhado por Patrícia Lins em 06/12/2026 às 14:30",
      );
      expect(first).toHaveTextContent("Ver com a logística.");
      expect(second).toHaveTextContent("aviso-mudanca.pdf");
      expect(second).toHaveTextContent(
        "Encaminhado por Marina Costa em 05/12/2026 às 09:00",
      );
      expect(second).not.toHaveTextContent("Nota");
    });

    it("says nothing was received when the inbox is empty", async () => {
      items = [];
      renderPortal("/documentos/recebidos", "finance");

      expect(
        await screen.findByText("Nenhum documento recebido"),
      ).toBeVisible();
    });

    it("offers Tentar de novo when the inbox fails and lists after the retry", async () => {
      failNextInbox = true;
      const { user } = renderPortal("/documentos/recebidos", "finance");

      expect(
        await screen.findByText(
          "Não foi possível carregar os documentos recebidos.",
        ),
      ).toBeVisible();
      await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

      expect(within(await inboxList()).getAllByRole("listitem")).toHaveLength(
        2,
      );
    });

    it.each(["finance", "manager"] as const)(
      "shows the menu item to %s",
      async (actor) => {
        renderPortal("/documentos/recebidos", actor);

        expect(
          await screen.findByRole("link", { name: "Documentos recebidos" }),
        ).toHaveAttribute("href", "/documentos/recebidos");
      },
    );

    it.each(["seller", "admin"] as const)(
      "hides the menu item from %s and refuses the page without asking the API",
      async (actor) => {
        renderPortal("/documentos/recebidos", actor);

        expect(
          await screen.findByText("Você não tem acesso a esta página"),
        ).toBeVisible();
        expect(
          screen.queryByRole("link", { name: "Documentos recebidos" }),
        ).toBeNull();
        expect(inboxCalls).toBe(0);
      },
    );
  },
);

// Task #44 (F24, US-024): finance opens the PDF of a forwarded document.
describe("Task #44 opening the PDF of a received document", () => {
  let fileCalls: string[];

  beforeEach(() => {
    fileCalls = [];
    // jsdom has no object URLs; the triage PDF viewer needs one (#20).
    URL.createObjectURL = vi.fn(() => "blob:received-pdf");
    URL.revokeObjectURL = vi.fn();
    server.use(
      http.get(`${API}/documents/:id/file`, ({ params }) => {
        fileCalls.push(String(params.id));
        return new HttpResponse("%PDF-1.7", {
          headers: { "Content-Type": "application/pdf" },
        });
      }),
    );
  });

  it("opens and closes the PDF under the item for finance", async () => {
    const { user } = renderPortal("/documentos/recebidos", "finance");
    const [first] = within(await inboxList()).getAllByRole("listitem");

    const open = within(first).getByRole("button", { name: "Abrir PDF" });
    expect(open).toHaveAttribute("aria-expanded", "false");
    await user.click(open);

    const pdf = await within(first).findByRole("region", {
      name: "PDF do documento",
    });
    await waitFor(() => {
      expect(
        pdf.querySelector('object[type="application/pdf"]'),
      ).toHaveAttribute("data", "blob:received-pdf");
    });
    expect(fileCalls).toEqual(["12"]);
    const close = within(first).getByRole("button", { name: "Fechar PDF" });
    expect(close).toHaveAttribute("aria-expanded", "true");

    await user.click(close);
    expect(
      within(first).queryByRole("region", { name: "PDF do documento" }),
    ).toBeNull();
  });
});
