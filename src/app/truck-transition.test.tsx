import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ApiClientProvider } from "@/shared/lib/api/api-client-context";
import { createBrowserApiClient } from "@/shared/lib/api/client";
import { clearSessionToken } from "@/shared/lib/auth/session-token";
import { server } from "@/shared/testing/msw/server";

import { routes } from "./router";

// MR2-08: the delivery-truck transition after a real sign-in, through the real
// router. Only HTTP (MSW) is simulated.

const API = "http://localhost:3001";
const PASSWORD = "test-password";
const MANAGER = {
  id: 1,
  name: "Fernanda Cavalcanti",
  email: "fernanda.cavalcanti@distrilux.test",
  role: "MANAGER",
} as const;

beforeEach(() => {
  server.use(
    http.post(`${API}/auth/login`, async ({ request }) => {
      const body = (await request.json()) as { password: string };
      if (body.password !== PASSWORD)
        return HttpResponse.json(
          {
            type: "about:blank",
            title: "Unauthorized",
            status: 401,
            detail: "E-mail ou senha incorretos",
            instance: "/auth/login",
          },
          { status: 401 },
        );
      return HttpResponse.json({ token: "token-manager", user: MANAGER });
    }),
    http.get(`${API}/auth/me`, () => HttpResponse.json(MANAGER)),
  );
});

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
  localStorage.clear();
  document.documentElement.classList.remove("rm");
});

function renderApp() {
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
  return { router, user: userEvent.setup() };
}

async function signIn(
  user: ReturnType<typeof userEvent.setup>,
  password = PASSWORD,
) {
  await user.type(await screen.findByLabelText("E-mail"), MANAGER.email);
  await user.type(screen.getByLabelText("Senha"), password);
  await user.click(screen.getByRole("button", { name: "Entrar" }));
}

const truck = () => document.querySelector("[data-truck-transition]");

describe("MR2-08 delivery-truck transition", { timeout: 15_000 }, () => {
  it("drives once over the new page after a real sign-in, hidden from assistive technology", async () => {
    const { user } = renderApp();

    await signIn(user);

    await screen.findByRole("heading", { level: 1, name: "Painel" });
    const layer = await waitFor(() => {
      expect(truck()).not.toBeNull();
      return truck()!;
    });
    expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(layer).toHaveTextContent("MATERIAIS ELÉTRICOS");
    expect(layer.querySelector(".animate-truck-drive")).not.toBeNull();
    expect(layer.querySelector(".animate-truck-reveal")).not.toBeNull();
  });

  it("leaves when it ends, moves focus to the page heading and never comes back", async () => {
    const { router, user } = renderApp();
    await signIn(user);
    const heading = await screen.findByRole("heading", {
      level: 1,
      name: "Painel",
    });
    const layer = await waitFor(() => {
      expect(truck()).not.toBeNull();
      return truck()!;
    });

    fireEvent.animationEnd(layer.querySelector(".animate-truck-drive")!, {
      animationName: "truck-drive",
    });

    await waitFor(() => expect(truck()).toBeNull());
    expect(heading).toHaveFocus();
    expect(router.state.location.pathname).toBe("/painel");
    expect(
      (router.state.location.state as { truck?: boolean } | null)?.truck,
    ).toBeFalsy();
  });

  it("does not drive on a failed sign-in", async () => {
    const { user } = renderApp();

    await signIn(user, "wrong-password");

    await screen.findByText("E-mail ou senha incorretos");
    expect(truck()).toBeNull();
  });

  it("does not drive with motion switched off, and still opens the page", async () => {
    localStorage.setItem("distrilux.motion", "off");
    const { router, user } = renderApp();

    await signIn(user);

    await screen.findByRole("heading", { level: 1, name: "Painel" });
    expect(router.state.location.pathname).toBe("/painel");
    expect(truck()).toBeNull();
  });
});
