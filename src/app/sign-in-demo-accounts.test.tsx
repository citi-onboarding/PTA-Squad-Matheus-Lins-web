import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import {
  createMemoryRouter,
  RouterProvider,
  useLocation,
} from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SignInPage } from "@/features/auth/components/sign-in-page";
import { homePathFor } from "@/features/auth/lib/role-access";
import { ApiClientProvider } from "@/shared/lib/api/api-client-context";
import { createBrowserApiClient } from "@/shared/lib/api/client";
import { server } from "@/shared/testing/msw/server";

// MR2-10: the presentation accounts below the sign-in card. Only HTTP (MSW)
// is simulated.

const API = "http://localhost:3001";

const ACCOUNTS = [
  { name: "Ana", email: "ana@example.test", label: "Ana (vendedor)" },
  { name: "Bia", email: "bia@example.test", label: "Bia (gerente)" },
];

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

/** Shows where the sign-in sent the user. */
function Landing() {
  return <p>Destino: {useLocation().pathname}</p>;
}

function renderSignIn(
  demoAccounts?: { name: string; email: string; label: string }[],
  demoPassword?: string,
) {
  const Page = SignInPage as (props: {
    demoAccounts?: typeof demoAccounts;
    demoPassword?: string;
  }) => React.ReactNode;
  const client = createBrowserApiClient({ baseUrl: API });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createMemoryRouter(
    [
      {
        path: "/entrar",
        element: (
          <Page demoAccounts={demoAccounts} demoPassword={demoPassword} />
        ),
      },
      { path: "*", element: <Landing /> },
    ],
    { initialEntries: ["/entrar"] },
  );
  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={client}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup() };
}

describe("MR2-10 presentation accounts on the sign-in", () => {
  it("lists the configured accounts as buttons, in order", async () => {
    renderSignIn(ACCOUNTS);

    const list = await screen.findByRole("list", {
      name: "Contas de apresentação",
    });
    expect(
      within(list)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Ana (vendedor)", "Bia (gerente)"]);
  });

  it("fills only the e-mail, focuses the password and sends nothing", async () => {
    const login = vi.fn();
    server.use(
      http.post(`${API}/auth/login`, () => {
        login();
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    const { user } = renderSignIn(ACCOUNTS);

    await user.click(
      await screen.findByRole("button", { name: "Bia (gerente)" }),
    );

    expect(screen.getByLabelText("E-mail")).toHaveValue("bia@example.test");
    const password = screen.getByLabelText("Senha");
    expect(password).toHaveValue("");
    expect(password).toHaveFocus();
    expect(login).not.toHaveBeenCalled();
  });

  it("renders no list without accounts", async () => {
    renderSignIn([]);

    await screen.findByRole("heading", { name: "Entrar no portal" });
    expect(
      screen.queryByRole("list", { name: "Contas de apresentação" }),
    ).toBeNull();
  });

  it("signs in with one click when a presentation password is given", async () => {
    const received: { email: string; password: string }[] = [];
    server.use(
      http.post(`${API}/auth/login`, async ({ request }) => {
        const body = (await request.json()) as {
          email: string;
          password: string;
        };
        received.push(body);
        return HttpResponse.json({
          token: "token-manager",
          user: { id: 1, name: "Bia", email: body.email, role: "MANAGER" },
        });
      }),
    );
    const { user } = renderSignIn(ACCOUNTS, "presentation-password");

    await user.click(
      await screen.findByRole("button", { name: "Bia (gerente)" }),
    );

    expect(
      await screen.findByText(`Destino: ${homePathFor("MANAGER")}`),
    ).toBeInTheDocument();
    expect(received).toEqual([
      { email: "bia@example.test", password: "presentation-password" },
    ]);
  });
});
