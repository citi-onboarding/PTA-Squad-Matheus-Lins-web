import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientProvider } from "@/shared/lib/api/api-client-context";
import { createBrowserApiClient } from "@/shared/lib/api/client";
import { clearSessionToken } from "@/shared/lib/auth/session-token";
import { server } from "@/shared/testing/msw/server";

import { routes } from "./router";

// MR2-08: the charged sign-in, through the real router. Only HTTP (MSW) and
// browser APIs jsdom lacks (matchMedia, canvas, animation frames) are
// simulated.

const API = "http://localhost:3001";

beforeEach(() => {
  server.use(
    http.post(`${API}/auth/login`, () =>
      HttpResponse.json(
        {
          type: "about:blank",
          title: "Unauthorized",
          status: 401,
          detail: "E-mail ou senha incorretos",
          instance: "/auth/login",
        },
        { status: 401 },
      ),
    ),
  );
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

/** The "Movimento" switch turned off on this device: the only way to stop motion. */
function motionSwitchedOff() {
  systemReducedMotion(false);
  localStorage.setItem("distrilux.motion", "off");
}

function systemReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduce : false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

function renderSignIn() {
  const client = createBrowserApiClient({ baseUrl: API });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: ["/entrar"] });
  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={client}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup() };
}

describe("MR2-08 charged sign-in", { timeout: 15_000 }, () => {
  it("shows the card with the brand, the heading, the help line and the same form", async () => {
    systemReducedMotion(false);
    renderSignIn();

    const card = await screen.findByRole("region", {
      name: "Entrar no portal",
    });
    expect(card.querySelector("[data-brand-lockup]")).not.toBeNull();
    expect(
      within(card).getByRole("heading", { level: 1, name: "Entrar no portal" }),
    ).toBeInTheDocument();
    expect(card).toHaveTextContent("Use o e-mail e a senha da DistriLux.");
    expect(within(card).getByLabelText("E-mail")).toBeInTheDocument();
    expect(within(card).getByLabelText("Senha")).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Entrar" }),
    ).toBeInTheDocument();
    expect(card).toHaveClass("before:animate-conic-spin");
  });

  it("shows the hero column with the eyebrow, the sentence, the paragraph and three stat pills", async () => {
    systemReducedMotion(false);
    renderSignIn();

    const hero = await screen.findByRole("complementary", {
      name: "Sobre o portal",
    });
    expect(hero).toHaveTextContent("Portal de pedidos · DistriLux");
    expect(
      within(hero).getByRole("heading", {
        level: 2,
        name: /^Do pedido ao ERP,/,
      }),
    ).toBeInTheDocument();
    expect(hero).toHaveTextContent(
      "Busque o cliente, veja o limite disponível, monte o pedido e envie ao ERP.",
    );
    expect(within(hero).getAllByRole("listitem")).toHaveLength(3);
    // Hidden below 900 px (DESIGN.md, Responsive).
    expect(hero).toHaveClass("hidden", "min-[900px]:grid");
  });

  it("puts the form before the hero in reading order, so the keyboard reaches it first", async () => {
    systemReducedMotion(false);
    renderSignIn();

    const card = await screen.findByRole("region", {
      name: "Entrar no portal",
    });
    const hero = screen.getByRole("complementary", { name: "Sobre o portal" });
    expect(
      card.compareDocumentPosition(hero) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("renders the atmosphere behind the sign-in while motion is on", async () => {
    systemReducedMotion(false);
    renderSignIn();

    await waitFor(() =>
      expect(document.querySelector("[data-atmosphere]")).not.toBeNull(),
    );
    expect(document.querySelector("[data-atmosphere]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("with motion off: no atmosphere and a static first payoff in one heading", async () => {
    motionSwitchedOff();
    renderSignIn();

    const hero = await screen.findByRole("complementary", {
      name: "Sobre o portal",
    });
    expect(
      within(hero).getByRole("heading", {
        level: 2,
        name: "Do pedido ao ERP, sem retrabalho",
      }),
    ).toBeInTheDocument();
    expect(hero.querySelector("[data-typewriter]")).toHaveTextContent(
      "sem retrabalho",
    );
    expect(document.querySelector("[data-atmosphere]")).toBeNull();
  });

  it("shakes the card on a wrong password and keeps the message", async () => {
    systemReducedMotion(false);
    const { user } = renderSignIn();

    await user.type(await screen.findByLabelText("E-mail"), "a@b.test");
    await user.type(screen.getByLabelText("Senha"), "wrong");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "E-mail ou senha incorretos",
    );
    expect(
      screen.getByRole("region", { name: "Entrar no portal" }),
    ).toHaveClass("animate-shake");
  });
  it("pops the card in and rises the hero items in a cascade", async () => {
    systemReducedMotion(false);
    renderSignIn();

    const card = await screen.findByRole("region", {
      name: "Entrar no portal",
    });
    expect(card).toHaveClass("animate-pop");
    const hero = screen.getByRole("complementary", { name: "Sobre o portal" });
    const items = [...hero.querySelectorAll<HTMLElement>("[data-rise]")];
    expect(items).toHaveLength(4);
    items.forEach((item, index) => {
      expect(item).toHaveClass("animate-rise");
      expect(item.style.getPropertyValue("--i")).toBe(String(index));
    });
  });

  it("shifts the hero toward the pointer by at most 12 px and 8 px, never the card", async () => {
    systemReducedMotion(false);
    renderSignIn();

    const card = await screen.findByRole("region", {
      name: "Entrar no portal",
    });
    const hero = screen.getByRole("complementary", { name: "Sobre o portal" });
    expect(hero).toHaveClass(
      "translate-x-(--parallax-x)",
      "translate-y-(--parallax-y)",
    );

    window.dispatchEvent(
      new MouseEvent("pointermove", {
        clientX: window.innerWidth,
        clientY: window.innerHeight,
      }),
    );
    await waitFor(() =>
      expect(hero.style.getPropertyValue("--parallax-x")).toBe("12px"),
    );
    expect(hero.style.getPropertyValue("--parallax-y")).toBe("8px");

    window.dispatchEvent(
      new MouseEvent("pointermove", { clientX: 0, clientY: 0 }),
    );
    await waitFor(() =>
      expect(hero.style.getPropertyValue("--parallax-x")).toBe("-12px"),
    );
    expect(hero.style.getPropertyValue("--parallax-y")).toBe("-8px");
    expect(card.style.getPropertyValue("--parallax-x")).toBe("");
  });

  it("with motion off: no pop, no cascade and no parallax", async () => {
    motionSwitchedOff();
    renderSignIn();

    const card = await screen.findByRole("region", {
      name: "Entrar no portal",
    });
    expect(card).not.toHaveClass("animate-pop");
    const hero = screen.getByRole("complementary", { name: "Sobre o portal" });
    expect(hero.querySelector(".animate-rise")).toBeNull();

    window.dispatchEvent(
      new MouseEvent("pointermove", { clientX: 0, clientY: 0 }),
    );
    expect(hero.style.getPropertyValue("--parallax-x")).toBe("");
  });

  it("animates even when the system asks for reduced motion (MR2-06)", async () => {
    systemReducedMotion(true);
    renderSignIn();

    const card = await screen.findByRole("region", {
      name: "Entrar no portal",
    });
    expect(card).toHaveClass("animate-pop");
    const hero = screen.getByRole("complementary", { name: "Sobre o portal" });
    expect(hero.querySelectorAll(".animate-rise")).toHaveLength(4);
    await waitFor(() =>
      expect(document.querySelector("[data-atmosphere]")).not.toBeNull(),
    );
    window.dispatchEvent(
      new MouseEvent("pointermove", {
        clientX: window.innerWidth,
        clientY: window.innerHeight,
      }),
    );
    await waitFor(() =>
      expect(hero.style.getPropertyValue("--parallax-x")).toBe("12px"),
    );
  });
});
