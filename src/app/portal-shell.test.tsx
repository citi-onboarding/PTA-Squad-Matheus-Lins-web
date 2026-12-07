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

// MR2-04 / MR2-05 / MR2-06 / MR2-07: the v2 portal shell, through the real
// router. Only HTTP (MSW) and browser APIs jsdom lacks (matchMedia, canvas,
// animation frames) are simulated.

const API = "http://localhost:3001";

const manager = {
  id: 2,
  name: "Fernanda Albuquerque",
  email: "f@x.test",
  role: "MANAGER",
};

/** 17:00Z is 14:00 in Recife. */
const syncOk = {
  customers: {
    lastSuccessAt: "2026-11-30T17:00:00.000Z",
    lastAttemptAt: "2026-11-30T17:00:00.000Z",
    lastResult: "SUCCESS",
  },
  products: {
    lastSuccessAt: "2026-11-30T17:00:00.000Z",
    lastAttemptAt: "2026-11-30T17:00:00.000Z",
    lastResult: "SUCCESS",
  },
  receivables: {
    lastSuccessAt: "2026-11-30T17:00:00.000Z",
    lastAttemptAt: "2026-11-30T17:00:00.000Z",
    lastResult: "SUCCESS",
  },
};

beforeAll(() => configure({ asyncUtilTimeout: 5_000 }));
afterAll(() => configure({ asyncUtilTimeout: 1_000 }));

beforeEach(() => {
  server.use(
    http.get(`${API}/auth/me`, () => HttpResponse.json(manager)),
    http.get(`${API}/sync/status`, () => HttpResponse.json(syncOk)),
    http.get(`${API}/customers`, () => HttpResponse.json({ items: [] })),
    http.post(
      `${API}/auth/logout`,
      () => new HttpResponse(null, { status: 204 }),
    ),
  );
  // jsdom draws nothing on a canvas and runs no animation frames.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    new Proxy({}, { get: () => () => undefined }) as CanvasRenderingContext2D,
  );
  vi.stubGlobal("requestAnimationFrame", vi.fn());
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
  localStorage.clear();
  document.documentElement.classList.remove("rm");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The system reduced-motion preference, through `matchMedia`. */
function systemReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduce : false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

function renderPortal(path = "/clientes") {
  setSessionToken("token-manager");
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

describe("MR2-04 v2 portal shell", { timeout: 15_000 }, () => {
  it("lists the role's pages under the role group and marks the current one", async () => {
    systemReducedMotion(false);
    renderPortal("/clientes");

    const nav = await screen.findByRole("navigation", {
      name: "Menu principal",
    });
    // The group label; the user card repeats the role (DESIGN.md v2 shell).
    expect(
      within(nav).getByText("Gerente comercial", { selector: "p" }),
    ).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Clientes" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      within(nav).getByRole("link", { name: "Painel" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("shows the signed-in user card with initials, name, and role, and one Sair", async () => {
    systemReducedMotion(false);
    renderPortal();

    const card = await screen.findByRole("group", {
      name: "Usuário conectado",
    });
    expect(card).toHaveTextContent("FA");
    expect(card).toHaveTextContent("Fernanda Albuquerque");
    expect(card).toHaveTextContent("Gerente comercial");
    expect(screen.getAllByRole("button", { name: "Sair" })).toHaveLength(1);
  });

  it("shows the real ERP sync time in the status strip with a success tone", async () => {
    systemReducedMotion(false);
    renderPortal();

    const strip = await screen.findByRole("status", {
      name: "Sincronização com o ERP",
    });
    await waitFor(() =>
      expect(strip).toHaveTextContent(
        "Sincronizado com o ERP em 30/11/2026 às 14:00",
      ),
    );
    expect(strip).toHaveAttribute("data-tone", "success");
  });

  it("warns in the status strip when the sync status is unavailable", async () => {
    systemReducedMotion(false);
    server.use(
      http.get(`${API}/sync/status`, () =>
        HttpResponse.json({ status: 500 }, { status: 500 }),
      ),
    );
    renderPortal();

    const strip = await screen.findByRole("status", {
      name: "Sincronização com o ERP",
    });
    await waitFor(() =>
      expect(strip).toHaveTextContent("Sincronização indisponível"),
    );
    expect(strip).toHaveAttribute("data-tone", "warning");
  });

  it("opens the account menu from the keyboard and returns the focus on Escape", async () => {
    systemReducedMotion(false);
    const { user } = renderPortal();

    const trigger = await screen.findByRole("button", {
      name: /Menu da conta/,
    });
    trigger.focus();
    await user.keyboard("{Enter}");

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("switch", { name: "Movimento" })).toBeVisible();

    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });
});

describe(
  "MR2-04 shell matches the reference prototype",
  { timeout: 15_000 },
  () => {
    it("puts the brand lockup at the top of the sidebar and keeps the header for narrow screens", async () => {
      systemReducedMotion(false);
      renderPortal();

      const nav = await screen.findByRole("navigation", {
        name: "Menu principal",
      });
      const lockup = nav.querySelector("[data-brand-lockup]");
      expect(lockup).not.toBeNull();
      expect(nav.firstElementChild).toBe(lockup);
      expect(lockup).toHaveTextContent("DistriLux");
      expect(lockup).toHaveTextContent("Portal");
      expect(screen.getByRole("banner")).toHaveClass("md:hidden");
    });

    it("fills both avatars with the role colour and canvas initials", async () => {
      systemReducedMotion(false);
      renderPortal();

      const card = await screen.findByRole("group", {
        name: "Usuário conectado",
      });
      const trigger = screen.getByRole("button", { name: /Menu da conta/ });
      for (const avatar of [
        card.querySelector("[data-avatar]"),
        trigger.querySelector("[data-avatar]"),
      ]) {
        expect(avatar).toHaveTextContent("FA");
        expect(avatar).toHaveClass("bg-role-manager", "text-canvas");
      }
    });

    it("uses the seller colour for a seller", async () => {
      systemReducedMotion(false);
      server.use(
        http.get(`${API}/auth/me`, () =>
          HttpResponse.json({ ...manager, role: "SELLER" }),
        ),
      );
      renderPortal();

      const card = await screen.findByRole("group", {
        name: "Usuário conectado",
      });
      expect(card.querySelector("[data-avatar]")).toHaveClass("bg-role-seller");
    });

    it("shows the user's name in the account pill and in its accessible name", async () => {
      systemReducedMotion(false);
      renderPortal();

      const trigger = await screen.findByRole("button", {
        name: /Menu da conta/,
      });
      expect(trigger).toHaveAccessibleName(/Fernanda Albuquerque/);
      expect(trigger).toHaveTextContent("Fernanda Albuquerque");
      expect(trigger).toHaveClass("rounded-pill");
    });

    it("colours the status strip text with its tone", async () => {
      systemReducedMotion(false);
      renderPortal();

      const strip = await screen.findByRole("status", {
        name: "Sincronização com o ERP",
      });
      await waitFor(() =>
        expect(strip).toHaveAttribute("data-tone", "success"),
      );
      expect(strip).toHaveClass("text-success");
    });

    it("colours the warning variant yellow", async () => {
      systemReducedMotion(false);
      server.use(
        http.get(`${API}/sync/status`, () =>
          HttpResponse.json({ status: 500 }, { status: 500 }),
        ),
      );
      renderPortal();

      const strip = await screen.findByRole("status", {
        name: "Sincronização com o ERP",
      });
      await waitFor(() =>
        expect(strip).toHaveAttribute("data-tone", "warning"),
      );
      expect(strip).toHaveClass("text-warning");
    });

    it("keeps the sidebar lockup to the tile and DistriLux below 1000 px (MR2-05)", async () => {
      systemReducedMotion(false);
      renderPortal();

      const nav = await screen.findByRole("navigation", {
        name: "Menu principal",
      });
      const lockup = nav.querySelector("[data-brand-lockup]")!;
      const area = lockup.querySelectorAll("[data-brand-area]");
      expect(area).toHaveLength(2);
      for (const part of area) expect(part).toHaveClass("max-[1000px]:hidden");
      expect(lockup.querySelector(".animate-brand-pulse")).not.toHaveClass(
        "max-[1000px]:hidden",
      );
    });

    it("animates the brand tile, the area word and its dot", async () => {
      systemReducedMotion(false);
      renderPortal();

      const nav = await screen.findByRole("navigation", {
        name: "Menu principal",
      });
      const lockup = nav.querySelector("[data-brand-lockup]")!;
      expect(lockup.querySelector(".animate-brand-pulse")).not.toBeNull();
      expect(lockup.querySelector(".animate-brand-shimmer")).not.toBeNull();
      expect(lockup.querySelector(".animate-brand-breathe")).not.toBeNull();
    });
  },
);

describe(
  "MR2-06 / MR2-07 Movimento switch and atmosphere",
  { timeout: 15_000 },
  () => {
    it("starts off without the atmosphere under system reduced motion", async () => {
      systemReducedMotion(true);
      const { user } = renderPortal();

      await user.click(
        await screen.findByRole("button", { name: /Menu da conta/ }),
      );
      expect(screen.getByRole("switch", { name: "Movimento" })).toHaveAttribute(
        "aria-checked",
        "false",
      );
      expect(document.documentElement).toHaveClass("rm");
      expect(document.querySelector("[data-atmosphere]")).toBeNull();
    });

    it("turns motion back on from the switch after it was turned off", async () => {
      systemReducedMotion(true);
      localStorage.setItem("distrilux.motion", "off");
      const { user } = renderPortal();

      await user.click(
        await screen.findByRole("button", { name: /Menu da conta/ }),
      );
      const toggle = screen.getByRole("switch", { name: "Movimento" });
      expect(toggle).toHaveAttribute("aria-checked", "false");
      expect(document.documentElement).toHaveClass("rm");
      expect(document.querySelector("[data-atmosphere]")).toBeNull();

      await user.click(toggle);

      expect(toggle).toHaveAttribute("aria-checked", "true");
      expect(document.documentElement).not.toHaveClass("rm");
      expect(localStorage.getItem("distrilux.motion")).toBe("on");
    });

    it("keeps the atmosphere out of the internal pages with motion on", async () => {
      systemReducedMotion(false);
      renderPortal();

      await screen.findByRole("button", { name: /Menu da conta/ });
      expect(document.documentElement).not.toHaveClass("rm");
      // Long enough for a lazy module to load and render, were there one.
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(document.querySelector("[data-atmosphere]")).toBeNull();
    });

    it("stores the choice when the switch turns motion off", async () => {
      systemReducedMotion(false);
      const { user } = renderPortal();

      await user.click(
        await screen.findByRole("button", { name: /Menu da conta/ }),
      );
      await user.click(screen.getByRole("switch", { name: "Movimento" }));

      expect(document.querySelector("[data-atmosphere]")).toBeNull();
      expect(localStorage.getItem("distrilux.motion")).toBe("off");
    });
  },
);
