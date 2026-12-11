import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientProvider } from "@/shared/lib/api/api-client-context";
import { createBrowserApiClient } from "@/shared/lib/api/client";
import {
  clearSessionToken,
  getSessionToken,
  setSessionToken,
} from "@/shared/lib/auth/session-token";
import { server } from "@/shared/testing/msw/server";

import { routes } from "./router";

const API = "http://localhost:3001";
const USERS = "/admin/usuarios";
const HISTORY = "/admin/sincronizacao";
const PASSWORD = "synthetic-F01-password";
const ADMIN_TOKEN = "synthetic-admin-session";
const DENIAL = "Você não tem acesso a esta página";

const admin = {
  id: 1,
  name: "Ana Admin",
  email: "ana@example.test",
  role: "ADMIN",
  sellerCode: null,
  active: true,
};
const finance = {
  id: 2,
  name: "Beatriz Financeiro",
  email: "beatriz@example.test",
  role: "FINANCE",
  sellerCode: null,
  active: true,
};
const seller = {
  id: 3,
  name: "Caio Vendedor",
  email: "caio@example.test",
  role: "SELLER",
  sellerCode: "ERP-003",
  active: true,
};
const newSeller = {
  id: 4,
  name: "Dora Vendedora",
  email: "dora@example.test",
  role: "SELLER",
  sellerCode: "ERP-004",
  active: true,
};

const runs = [
  {
    type: "ERP_SYNC",
    entity: "receivables",
    startedAt: "2026-12-07T12:10:00.000Z",
    finishedAt: null,
    result: "RUNNING",
    itemsRead: 0,
    itemsRejected: 0,
    error: null,
  },
  {
    type: "ERP_SYNC",
    entity: "products",
    startedAt: "2026-12-07T12:00:00.000Z",
    finishedAt: "2026-12-07T12:01:00.000Z",
    result: "FAILURE",
    itemsRead: 43,
    itemsRejected: 2,
    error: "erp error: http 503",
  },
  {
    type: "ERP_SYNC",
    entity: "customers",
    startedAt: "2026-12-07T11:00:00.000Z",
    finishedAt: "2026-12-07T11:02:00.000Z",
    result: "SUCCESS",
    itemsRead: 85,
    itemsRejected: 1,
    error: null,
  },
];

function problem(status: number, instance: string) {
  return HttpResponse.json(
    {
      type: "about:blank",
      title: "Administrative problem",
      status,
      detail: "synthetic private server diagnostic",
      instance,
      requestId: "synthetic-request",
    },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}

function historyPage(page: number, items = runs, totalItems = items.length) {
  return { items, page, pageSize: 50, totalItems };
}

function deferredResponse() {
  let complete!: (response: Response) => void;
  const response = new Promise<Response>((resolve) => {
    complete = resolve;
  });
  return { response, complete };
}

let people: Array<typeof admin | typeof finance | typeof seller>;
let actor: Omit<typeof admin, "sellerCode" | "active">;
let sessionRevoked: boolean;
let meCalls: number;
let userReads: Array<string | null>;
let statusReads: Array<string | null>;
let creates: unknown[];
let patches: { id: string; body: unknown }[];
let pages: URLSearchParams[];

beforeEach(() => {
  people = [admin, finance, seller];
  actor = admin;
  sessionRevoked = false;
  meCalls = 0;
  userReads = [];
  statusReads = [];
  creates = [];
  patches = [];
  pages = [];
  server.use(
    http.get(`${API}/auth/me`, ({ request }) => {
      meCalls += 1;
      if (sessionRevoked || !request.headers.has("Authorization"))
        return problem(401, "/auth/me");
      const { id, name, email, role } = actor;
      return HttpResponse.json({ id, name, email, role });
    }),
    http.get(`${API}/users`, ({ request }) => {
      userReads.push(request.headers.get("Authorization"));
      const status = new URL(request.url).searchParams.get("status");
      statusReads.push(status);
      // The API's order: active accounts first (task #28, 2026-12-08).
      const listed = [...people]
        .filter(
          (person) =>
            !status ||
            status === "all" ||
            person.active === (status === "active"),
        )
        .sort((a, b) => Number(b.active) - Number(a.active));
      return HttpResponse.json({ items: listed });
    }),
    http.post(`${API}/users`, async ({ request }) => {
      creates.push(await request.json());
      people = [...people, newSeller];
      return HttpResponse.json(newSeller, { status: 201 });
    }),
    http.patch(`${API}/users/:id`, async ({ request, params }) => {
      const id = String(params.id);
      const body = (await request.json()) as {
        name?: string;
        email?: string;
        role?: string;
        sellerCode?: string | null;
        password?: string;
        active?: boolean;
      };
      patches.push({ id, body });
      const account = people.find((person) => String(person.id) === id);
      if (!account) return problem(404, "/users/:id");
      const role = body.role ?? account.role;
      const updated = {
        ...account,
        name: body.name ?? account.name,
        email: body.email ?? account.email,
        active: body.active ?? account.active,
        role,
        sellerCode:
          role === "SELLER" ? (body.sellerCode ?? account.sellerCode) : null,
      };
      people = people.map((person) =>
        person.id === account.id ? updated : person,
      );
      if (account.id === actor.id) {
        actor = updated;
        if (body.password) sessionRevoked = true;
      }
      return HttpResponse.json(updated);
    }),
    http.get(`${API}/sync/runs`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      pages.push(params);
      return HttpResponse.json(historyPage(Number(params.get("page") ?? 1)));
    }),
  );
});

afterEach(() => {
  clearSessionToken();
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

function renderPortal(path: string, role = "ADMIN", previousPath?: string) {
  actor = { ...admin, role };
  if (role) setSessionToken(role === "ADMIN" ? ADMIN_TOKEN : `token-${role}`);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(routes, {
    initialEntries: previousPath ? [previousPath, path] : [path],
  });
  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={createBrowserApiClient({ baseUrl: API })}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
  return { router, queryClient, user: userEvent.setup() };
}

type User = ReturnType<typeof userEvent.setup>;

async function usersTable() {
  return screen.findByRole("table", { name: "Usuários" });
}

async function historyTable() {
  return screen.findByRole("table", { name: "Sincronização com o ERP" });
}

async function edit(user: User, name: string) {
  const row = await within(await usersTable()).findByRole("row", {
    name: new RegExp(name),
  });
  await user.click(within(row).getByRole("button", { name: /editar/i }));
  return within(await screen.findByRole("dialog", { name: /editar/i }));
}

async function openCreate(user: User) {
  await user.click(
    await screen.findByRole("button", { name: /cadastrar usuário/i }),
  );
  return within(
    await screen.findByRole("dialog", { name: /cadastrar usuário/i }),
  );
}

async function fillSeller(
  user: User,
  code = newSeller.sellerCode,
  email = newSeller.email,
) {
  const form = await openCreate(user);
  await user.type(form.getByLabelText(/^nome$/i), newSeller.name);
  await user.type(form.getByLabelText(/e-mail/i), email);
  await user.selectOptions(
    form.getByRole("combobox", { name: /papel/i }),
    "SELLER",
  );
  await user.type(form.getByLabelText(/código do vendedor/i), code);
  await user.type(form.getByLabelText(/senha inicial/i), PASSWORD);
  return form;
}

describe("F01 / US-001 administrative navigation (RN-08)", () => {
  it("replaces the legacy admin entry and goes back to the previous page", async () => {
    const { router } = renderPortal("/admin", "ADMIN", HISTORY);

    await waitFor(() => expect(router.state.location.pathname).toBe(USERS));
    expect(await usersTable()).toBeInTheDocument();
    await act(() => router.navigate(-1));
    expect(await historyTable()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(HISTORY);
  });

  it("opens the existing user and sync pages from the admin menu", async () => {
    const { user } = renderPortal(HISTORY);
    const menu = within(
      await screen.findByRole("navigation", { name: "Menu principal" }),
    );
    const userLink = menu.getByRole("link", { name: "Usuários" });
    const historyLink = menu.getByRole("link", {
      name: "Sincronização com o ERP",
    });
    expect(userLink).toHaveAttribute("href", USERS);
    expect(historyLink).toHaveAttribute("href", HISTORY);
    await user.click(userLink);
    expect(await usersTable()).toBeInTheDocument();
    await user.click(historyLink);
    expect(await historyTable()).toBeInTheDocument();
  });

  it.each([
    ["MANAGER", "/admin"],
    ["MANAGER", USERS],
    ["MANAGER", HISTORY],
    ["SELLER", "/admin"],
    ["SELLER", USERS],
    ["SELLER", HISTORY],
    ["FINANCE", "/admin"],
    ["FINANCE", USERS],
    ["FINANCE", HISTORY],
  ])(
    "CA05 denies %s at %s without a menu entry or administrative request",
    async (role, path) => {
      const { router } = renderPortal(path, role);
      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: DENIAL,
        }),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe(path);
      const menu = within(
        screen.getByRole("navigation", { name: "Menu principal" }),
      );
      expect(
        menu.queryByRole("link", { name: "Usuários" }),
      ).not.toBeInTheDocument();
      expect(
        menu.queryByRole("link", { name: "Sincronização com o ERP" }),
      ).not.toBeInTheDocument();
      expect(userReads).toHaveLength(0);
      expect(pages).toHaveLength(0);
    },
  );

  it.each(["/admin", USERS, HISTORY])(
    "sends a visitor at %s to sign-in",
    async (path) => {
      const { router } = renderPortal(path, "");
      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/entrar"),
      );
      expect(router.state.location.state).toEqual({ from: path });
      expect(userReads).toHaveLength(0);
      expect(pages).toHaveLength(0);
    },
  );

  it.each([
    [USERS, "/users"],
    [HISTORY, "/sync/runs"],
  ])(
    "uses the existing sign-in flow when the session is rejected at %s",
    async (path, endpoint) => {
      server.use(http.get(`${API}${endpoint}`, () => problem(401, endpoint)));
      const { router } = renderPortal(path);
      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/entrar"),
      );
      expect(getSessionToken()).toBeNull();
    },
  );
});

describe("F01 / US-001 user accounts (RN-08, RN-14)", () => {
  it("shows ordered public accounts including FINANCE, seller code and editing", async () => {
    renderPortal(USERS);
    const rows = within(await usersTable())
      .getAllByRole("row")
      .slice(1);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent(admin.email);
    expect(rows[0]).toHaveTextContent("Administrador");
    expect(rows[1]).toHaveTextContent(finance.name);
    expect(rows[1]).toHaveTextContent("Financeiro");
    expect(rows[2]).toHaveTextContent(seller.name);
    expect(rows[2]).toHaveTextContent(seller.sellerCode);
    expect(
      within(rows[2]).getByRole("button", { name: /editar/i }),
    ).toBeEnabled();
    expect(userReads).toEqual([`Bearer ${ADMIN_TOKEN}`]);
  });

  it("shows an empty list after loading and retries a failed listing", async () => {
    const pending = deferredResponse();
    server.use(
      http.get(`${API}/users`, () => pending.response, { once: true }),
    );
    const { user } = renderPortal(USERS);
    try {
      expect(
        await screen.findByText(/carregando usuários/i),
      ).toBeInTheDocument();
    } finally {
      pending.complete(problem(500, "/users"));
    }
    expect(await screen.findByRole("alert")).not.toHaveTextContent(
      /private server diagnostic/i,
    );
    server.use(
      http.get(`${API}/users`, () => HttpResponse.json({ items: [] })),
    );
    await user.click(screen.getByRole("button", { name: /tentar novamente/i }));
    expect(await screen.findByText(/nenhum usuário/i)).toBeInTheDocument();
  });

  it("CA01 creates a seller with the exact ERP code, refreshes the list and announces success", async () => {
    const { user } = renderPortal(USERS);
    const form = await fillSeller(user);
    await user.click(form.getByRole("button", { name: /cadastrar/i }));
    const row = await within(await usersTable()).findByRole("row", {
      name: /Dora Vendedora/,
    });
    expect(row).toHaveTextContent(newSeller.sellerCode);
    expect(await screen.findByText(/usuário cadastrado/i)).toBeInTheDocument();
    expect(creates).toEqual([
      {
        name: newSeller.name,
        email: newSeller.email,
        role: "SELLER",
        sellerCode: newSeller.sellerCode,
        password: PASSWORD,
      },
    ]);
    expect(userReads.length).toBeGreaterThan(1);
  });

  it.each([
    { status: 409, message: /e-mail.*já cadastr/i, scenario: "CA02" },
    {
      status: 422,
      message: /código.*(não encontr|não existe|inexistente)/i,
      scenario: "CA03",
    },
    {
      status: 400,
      message: /(campos|dados|informações|válid)/i,
      scenario: "invalid fields",
    },
    {
      status: 403,
      message: /(acesso|permissão|permitid)/i,
      scenario: "forbidden write",
    },
    {
      status: 500,
      message: /(não foi possível|tente novamente)/i,
      scenario: "unexpected failure",
    },
  ])(
    "reports status $status safely ($scenario)",
    async ({ status, message }) => {
      server.use(http.post(`${API}/users`, () => problem(status, "/users")));
      const { user } = renderPortal(USERS);
      const form = await fillSeller(
        user,
        status === 422 ? "UNKNOWN-CODE" : newSeller.sellerCode,
        status === 409 ? seller.email : newSeller.email,
      );
      await user.click(form.getByRole("button", { name: /cadastrar/i }));
      const feedback = await form.findByText(message);
      expect(feedback).not.toHaveTextContent(/private server diagnostic/);
      expect(screen.queryByText(/usuário cadastrado/i)).not.toBeInTheDocument();
    },
  );

  it("requires valid input and a seller code before sending a request", async () => {
    const { user } = renderPortal(USERS);
    const form = await openCreate(user);
    const name = form.getByLabelText(/^nome$/i);
    const email = form.getByLabelText(/e-mail/i);
    const password = form.getByLabelText(/senha inicial/i);
    await user.selectOptions(
      form.getByRole("combobox", { name: /papel/i }),
      "SELLER",
    );
    const code = form.getByLabelText(/código do vendedor/i);
    await user.type(email, "invalid");
    await user.type(password, "short");
    await user.click(form.getByRole("button", { name: /cadastrar/i }));
    for (const control of [name, email, password, code]) {
      expect(control).toHaveAttribute("aria-invalid", "true");
      expect(control).toHaveAccessibleDescription();
      expect(control.getAttribute("aria-describedby")).toBeTruthy();
    }
    expect(creates).toHaveLength(0);
  });

  it("hides the ERP field and never submits its non-null value for a non-seller", async () => {
    server.use(
      http.post(`${API}/users`, async ({ request }) => {
        creates.push(await request.json());
        return HttpResponse.json(
          { ...newSeller, role: "MANAGER", sellerCode: null },
          { status: 201 },
        );
      }),
    );
    const { user } = renderPortal(USERS);
    const form = await fillSeller(user);
    const role = form.getByRole("combobox", { name: /papel/i });
    expect(
      within(role).getByRole("option", { name: "Administrador" }),
    ).toHaveValue("ADMIN");
    await user.selectOptions(role, "MANAGER");
    expect(
      form.queryByLabelText(/código do vendedor/i),
    ).not.toBeInTheDocument();
    await user.click(form.getByRole("button", { name: /cadastrar/i }));
    await waitFor(() => expect(creates).toHaveLength(1));
    expect(creates[0]).toMatchObject({ role: "MANAGER" });
    expect(
      (creates[0] as { sellerCode?: string | null }).sellerCode ?? null,
    ).toBeNull();
  });

  it("keeps FINANCE when changing its name and omits unchanged fields from PATCH", async () => {
    const { user } = renderPortal(USERS);
    const form = await edit(user, finance.name);
    const email = form.getByLabelText(/e-mail/i);
    expect(email).toHaveValue(finance.email);
    expect(email.matches("[readonly], [disabled]")).toBe(false);
    expect(form.getByLabelText(/senha/i)).toHaveValue("");
    const name = form.getByLabelText(/^nome$/i);
    await user.clear(name);
    await user.type(name, "Beatriz Atualizada");
    await user.click(form.getByRole("button", { name: /salvar/i }));
    const row = await within(await usersTable()).findByRole("row", {
      name: /Beatriz Atualizada/,
    });
    expect(row).toHaveTextContent("Financeiro");
    expect(patches).toEqual([
      { id: String(finance.id), body: { name: "Beatriz Atualizada" } },
    ]);
    expect(getSessionToken()).toBe(ADMIN_TOKEN);
  });

  it("prevents self-demotion and sends no PATCH for an untouched form", async () => {
    const { user } = renderPortal(USERS);
    const form = await edit(user, admin.name);
    const role = form.queryByRole("combobox", { name: /papel/i });
    if (role) {
      expect(role).toHaveValue("ADMIN");
      expect(role).toBeDisabled();
    } else {
      expect(form.getByText("Administrador")).toBeInTheDocument();
    }
    await user.click(form.getByRole("button", { name: /salvar/i }));
    expect(patches).toHaveLength(0);
  });

  it("removes the ERP assignment when a seller becomes a manager", async () => {
    const { user } = renderPortal(USERS);
    const form = await edit(user, seller.name);
    await user.selectOptions(
      form.getByRole("combobox", { name: /papel/i }),
      "MANAGER",
    );
    expect(
      form.queryByLabelText(/código do vendedor/i),
    ).not.toBeInTheDocument();
    await user.click(form.getByRole("button", { name: /salvar/i }));
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0].id).toBe(String(seller.id));
    expect(patches[0].body).toMatchObject({ role: "MANAGER" });
    expect(
      Object.keys(patches[0].body as object).filter(
        (key) => key !== "sellerCode",
      ),
    ).toEqual(["role"]);
    expect(
      (patches[0].body as { sellerCode?: string | null }).sellerCode ?? null,
    ).toBeNull();
    const row = within(await usersTable()).getByRole("row", {
      name: new RegExp(seller.name),
    });
    await waitFor(() => expect(row).toHaveTextContent("Gerente"));
    expect(row).not.toHaveTextContent(seller.sellerCode);
  });

  it("changes only the password for another user without signing the acting admin out", async () => {
    const { user, router } = renderPortal(USERS);
    const form = await edit(user, seller.name);
    await user.type(form.getByLabelText(/senha/i), PASSWORD);
    await user.click(form.getByRole("button", { name: /salvar/i }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(patches).toEqual([
      { id: String(seller.id), body: { password: PASSWORD } },
    ]);
    expect(getSessionToken()).toBe(ADMIN_TOKEN);
    expect(router.state.location.pathname).toBe(USERS);
  });

  it("rechecks authentication after a self password change and follows the 401", async () => {
    const { user, router } = renderPortal(USERS);
    const form = await edit(user, admin.name);
    const before = meCalls;
    await user.type(form.getByLabelText(/senha/i), PASSWORD);
    await user.click(form.getByRole("button", { name: /salvar/i }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/entrar"));
    expect(patches).toEqual([
      { id: String(admin.id), body: { password: PASSWORD } },
    ]);
    expect(meCalls).toBeGreaterThan(before);
    expect(getSessionToken()).toBeNull();
  });

  it("reports a missing edit target without falsely confirming an update", async () => {
    server.use(
      http.patch(`${API}/users/:id`, () => problem(404, "/users/:id")),
    );
    const { user } = renderPortal(USERS);
    const form = await edit(user, seller.name);
    await user.type(form.getByLabelText(/^nome$/i), " Atualizado");
    await user.click(form.getByRole("button", { name: /salvar/i }));
    expect(
      await form.findByText(/usuário.*(não encontr|não existe)/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/usuário atualizado/i)).not.toBeInTheDocument();
  });

  it("keeps password out of logs, storage and caches both in flight and after submission", async () => {
    const pending = deferredResponse();
    const logs = [
      vi.spyOn(console, "log"),
      vi.spyOn(console, "info"),
      vi.spyOn(console, "warn"),
      vi.spyOn(console, "error"),
      vi.spyOn(console, "debug"),
    ];
    server.use(
      http.post(`${API}/users`, async ({ request }) => {
        creates.push(await request.json());
        return pending.response;
      }),
    );
    const { user, queryClient } = renderPortal(USERS);
    function expectNoPasswordLeak() {
      const visibleState = [
        { ...localStorage },
        { ...sessionStorage },
        queryClient
          .getQueryCache()
          .getAll()
          .map(({ state }) => state),
        queryClient
          .getMutationCache()
          .getAll()
          .map(({ state }) => state),
        logs.flatMap((log) => log.mock.calls),
        document.body.textContent,
      ];
      expect(JSON.stringify(visibleState)).not.toContain(PASSWORD);
    }
    const form = await fillSeller(user);
    const submit = form.getByRole("button", { name: /cadastrar/i });
    try {
      await user.click(submit);
      await waitFor(() => expect(creates).toHaveLength(1));
      expect(submit).toBeDisabled();
      await user.click(submit);
      expect(creates).toHaveLength(1);
      expectNoPasswordLeak();
    } finally {
      pending.complete(problem(500, "/users"));
    }
    await form.findByRole("alert");
    expectNoPasswordLeak();
    await user.keyboard("{Escape}");
    expect(screen.queryByLabelText(/senha inicial/i)).not.toBeInTheDocument();
  });

  it("rejects a malformed successful list without rendering unexpected account data", async () => {
    server.use(
      http.get(`${API}/users`, () =>
        HttpResponse.json({
          items: [{ ...admin, role: "SUPERUSER", password: PASSWORD }],
        }),
      ),
    );
    renderPortal(USERS);
    expect(await screen.findByRole("alert")).not.toHaveTextContent(
      /SUPERUSER|synthetic-F01-password/,
    );
    expect(
      screen.queryByRole("table", { name: "Usuários" }),
    ).not.toBeInTheDocument();
  });

  it.each(["POST", "PATCH"])(
    "rejects a malformed successful %s account response",
    async (method) => {
      if (method === "POST") {
        server.use(
          http.post(`${API}/users`, () =>
            HttpResponse.json(
              { ...newSeller, role: "UNKNOWN" },
              { status: 201 },
            ),
          ),
        );
      } else {
        server.use(
          http.patch(`${API}/users/:id`, () =>
            HttpResponse.json({ ...seller, sellerCode: 123 }),
          ),
        );
      }
      const { user } = renderPortal(USERS);
      const form =
        method === "POST"
          ? await fillSeller(user)
          : await edit(user, seller.name);
      if (method === "PATCH")
        await user.type(form.getByLabelText(/^nome$/i), " Atualizado");
      await user.click(form.getByRole("button", { name: /cadastrar|salvar/i }));
      expect(await form.findByRole("alert")).not.toHaveTextContent(/UNKNOWN/);
      expect(
        screen.queryByText(/usuário (cadastrado|atualizado)/i),
      ).not.toBeInTheDocument();
    },
  );
});

// Added by the PM on 2026-12-08 (task #28): the email is editable, finance
// is offered like the other roles, and an account is deactivated instead of
// deleted.
describe("F01 / US-001 task #28 email change, finance, and deactivation", () => {
  const deactivated = {
    id: 5,
    name: "Elisa Desligada",
    email: "elisa@example.test",
    role: "SELLER",
    sellerCode: "ERP-005",
    active: false,
  };

  async function row(name: string) {
    return within(await usersTable()).findByRole("row", {
      name: new RegExp(name),
    });
  }

  it("shows the Desativada badge and Reativar on a deactivated account", async () => {
    people = [admin, finance, seller, deactivated];
    renderPortal(USERS);

    const off = await row(deactivated.name);
    expect(within(off).getByText("Desativada")).toBeInTheDocument();
    expect(
      within(off).getByRole("button", { name: `Reativar ${deactivated.name}` }),
    ).toBeEnabled();
    const on = await row(seller.name);
    expect(within(on).queryByText("Desativada")).not.toBeInTheDocument();
    expect(
      within(on).getByRole("button", { name: `Desativar ${seller.name}` }),
    ).toBeEnabled();
  });

  it("filters the list by status through the API", async () => {
    people = [admin, finance, seller, deactivated];
    const { user } = renderPortal(USERS);
    await usersTable();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Situação" }),
      "inactive",
    );

    await waitFor(() => expect(statusReads.at(-1)).toBe("inactive"));
    await waitFor(() =>
      expect(
        within(screen.getByRole("table", { name: "Usuários" }))
          .getAllByRole("row")
          .slice(1),
      ).toHaveLength(1),
    );
    expect(statusReads[0]).toBe("all");
  });

  it("turns a seller test account into the real seller's account", async () => {
    const { user } = renderPortal(USERS);
    const form = await edit(user, seller.name);
    const email = form.getByLabelText(/e-mail/i);

    await user.clear(email);
    await user.type(email, "  Caio.Real@DistriLux.com.br ");
    await user.type(form.getByLabelText(/nova senha/i), PASSWORD);
    await user.click(form.getByRole("button", { name: /salvar/i }));

    const updated = await row(seller.name);
    expect(updated).toHaveTextContent("caio.real@distrilux.com.br");
    expect(updated).toHaveTextContent(seller.sellerCode);
    expect(patches).toEqual([
      {
        id: String(seller.id),
        body: { email: "caio.real@distrilux.com.br", password: PASSWORD },
      },
    ]);
    expect(await screen.findByText(/usuário atualizado/i)).toBeInTheDocument();
  });

  it("says when the new email is already in use", async () => {
    server.use(
      http.patch(`${API}/users/:id`, () => problem(409, "/users/:id")),
    );
    const { user } = renderPortal(USERS);
    const form = await edit(user, seller.name);
    const email = form.getByLabelText(/e-mail/i);

    await user.clear(email);
    await user.type(email, finance.email);
    await user.click(form.getByRole("button", { name: /salvar/i }));

    expect(await form.findByText(/e-mail.*já cadastr/i)).toBeInTheDocument();
    expect(screen.queryByText(/usuário atualizado/i)).not.toBeInTheDocument();
  });

  it("creates a finance account", async () => {
    const { user } = renderPortal(USERS);
    const form = await openCreate(user);

    await user.type(form.getByLabelText(/^nome$/i), "Sérgio Financeiro");
    await user.type(form.getByLabelText(/e-mail/i), "sergio@example.test");
    await user.selectOptions(
      form.getByRole("combobox", { name: /papel/i }),
      "FINANCE",
    );
    await user.type(form.getByLabelText(/senha inicial/i), PASSWORD);
    await user.click(form.getByRole("button", { name: /^cadastrar$/i }));

    await waitFor(() =>
      expect(creates).toEqual([
        {
          name: "Sérgio Financeiro",
          email: "sergio@example.test",
          role: "FINANCE",
          password: PASSWORD,
        },
      ]),
    );
  });

  it("asks for confirmation, then deactivates another account and shows the badge", async () => {
    const { user } = renderPortal(USERS);

    await user.click(
      within(await row(seller.name)).getByRole("button", {
        name: `Desativar ${seller.name}`,
      }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: `Desativar a conta de ${seller.name}?`,
    });
    expect(dialog).toHaveTextContent(
      "sai do portal e do app na hora e só volta a entrar depois que a conta for reativada",
    );
    expect(patches).toEqual([]);

    await user.click(
      within(dialog).getByRole("button", { name: "Desativar conta" }),
    );

    expect(await screen.findByText("Conta desativada.")).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: /Desativar a conta/ }),
    ).not.toBeInTheDocument();
    expect(patches).toEqual([
      { id: String(seller.id), body: { active: false } },
    ]);
    await waitFor(async () =>
      expect(
        within(await row(seller.name)).getByText("Desativada"),
      ).toBeInTheDocument(),
    );
  });

  it("cancels a deactivation without a request and returns focus", async () => {
    const { user } = renderPortal(USERS);
    const trigger = within(await row(seller.name)).getByRole("button", {
      name: `Desativar ${seller.name}`,
    });

    await user.click(trigger);
    const dialog = await screen.findByRole("dialog", {
      name: `Desativar a conta de ${seller.name}?`,
    });
    await user.click(within(dialog).getByRole("button", { name: "Fechar" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: /Desativar a conta/ }),
      ).not.toBeInTheDocument(),
    );
    expect(patches).toEqual([]);
    expect(trigger).toHaveFocus();
    expect(
      within(await row(seller.name)).queryByText("Desativada"),
    ).not.toBeInTheDocument();
  });

  it("reactivates a deactivated account", async () => {
    people = [admin, finance, seller, deactivated];
    const { user } = renderPortal(USERS);

    await user.click(
      within(await row(deactivated.name)).getByRole("button", {
        name: `Reativar ${deactivated.name}`,
      }),
    );

    expect(await screen.findByText("Conta reativada.")).toBeInTheDocument();
    expect(patches).toEqual([
      { id: String(deactivated.id), body: { active: true } },
    ]);
    await waitFor(async () =>
      expect(
        within(await row(deactivated.name)).queryByText("Desativada"),
      ).not.toBeInTheDocument(),
    );
  });

  it("refuses the administrator's own deactivation with the reason and no request", async () => {
    const { user } = renderPortal(USERS);

    await user.click(
      within(await row(admin.name)).getByRole("button", {
        name: `Desativar ${admin.name}`,
      }),
    );

    expect(
      await screen.findByText("Você não pode desativar a própria conta."),
    ).toBeInTheDocument();
    expect(patches).toEqual([]);
  });
});

describe("F01 / US-002 ERP synchronization history (RN-08, RN-15)", () => {
  it("CA04 renders every run field in the API order and uses Recife times", async () => {
    renderPortal(HISTORY);
    const table = within(await historyTable());
    const rows = table.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(3);
    expect(table.getAllByRole("columnheader")).toHaveLength(8);
    expect(rows[0]).toHaveTextContent(/títulos|receivables/i);
    expect(rows[0]).toHaveTextContent(/em andamento|em execução/i);
    expect(rows[1]).toHaveTextContent(/produtos|products/i);
    expect(rows[1]).toHaveTextContent(/falh/i);
    expect(rows[1]).toHaveTextContent(/503|erro de sincronização/i);
    expect(rows[1]).toHaveTextContent("43");
    expect(rows[1]).toHaveTextContent("2");
    expect(rows[1]).toHaveTextContent("09:00");
    expect(rows[1]).toHaveTextContent("09:01");
    expect(rows[2]).toHaveTextContent(/clientes|customers/i);
    expect(rows[2]).toHaveTextContent(/sucesso|concluíd/i);
    expect(screen.getByText(/sincronizado com o ERP em/i)).toBeInTheDocument();
  });

  it("fetches server pages of 50 and stops at both boundaries", async () => {
    const firstPage = Array.from({ length: 50 }, (_, index) => ({
      ...runs[0],
      startedAt: new Date(Date.UTC(2026, 11, 7, 12 - index)).toISOString(),
      entity: `Test entity ${index}`,
    }));
    server.use(
      http.get(`${API}/sync/runs`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        pages.push(params);
        const page = Number(params.get("page") ?? 1);
        return HttpResponse.json(
          historyPage(page, page === 1 ? firstPage : [runs[2]], 51),
        );
      }),
    );
    const { user } = renderPortal(HISTORY);
    expect(within(await historyTable()).getAllByRole("row")).toHaveLength(51);
    expect(screen.getByRole("button", { name: /anterior/i })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: /próxima/i }));
    expect(
      await within(await historyTable()).findByRole("row", {
        name: /clientes|customers/i,
      }),
    ).toBeInTheDocument();
    expect(within(await historyTable()).getAllByRole("row")).toHaveLength(2);
    expect(screen.getByRole("button", { name: /próxima/i })).toBeDisabled();
    expect(pages.map((params) => params.get("page") ?? "1")).toEqual([
      "1",
      "2",
    ]);
    expect(
      pages.every((params) =>
        [...params.keys()].every((key) => key === "page"),
      ),
    ).toBe(true);
    await user.click(screen.getByRole("button", { name: /anterior/i }));
    await waitFor(async () =>
      expect(within(await historyTable()).getAllByRole("row")).toHaveLength(51),
    );
  });

  it("distinguishes loading from an empty ERP history", async () => {
    const pending = deferredResponse();
    server.use(http.get(`${API}/sync/runs`, () => pending.response));
    renderPortal(HISTORY);
    try {
      expect(
        await screen.findByText(/carregando.*(sincroniza|histórico)/i),
      ).toBeInTheDocument();
    } finally {
      pending.complete(HttpResponse.json(historyPage(1, [])));
    }
    expect(
      await screen.findByText(/nenhuma sincronização|nenhuma execução/i),
    ).toBeInTheDocument();
    expect(
      screen
        .queryByRole("button", { name: /próxima/i })
        ?.hasAttribute("disabled") ?? true,
    ).toBe(true);
  });

  it.each([403, 500, "wrong history type", "wrong page size"] as const)(
    "rejects %s and retries without displaying raw diagnostics",
    async (failure) => {
      server.use(
        http.get(
          `${API}/sync/runs`,
          () => {
            if (typeof failure === "number")
              return problem(failure, "/sync/runs");
            if (failure === "wrong page size")
              return HttpResponse.json({ ...historyPage(1), pageSize: 25 });
            return HttpResponse.json(
              historyPage(1, [{ ...runs[0], type: "HISTORY_LOAD" }]),
            );
          },
          { once: true },
        ),
      );
      const { user } = renderPortal(HISTORY);
      expect(await screen.findByRole("alert")).not.toHaveTextContent(
        /private server diagnostic|HISTORY_LOAD/,
      );
      expect(
        screen.queryByRole("table", { name: "Sincronização com o ERP" }),
      ).not.toBeInTheDocument();
      await user.click(
        screen.getByRole("button", { name: /tentar novamente/i }),
      );
      expect(await historyTable()).toBeInTheDocument();
    },
  );
});
