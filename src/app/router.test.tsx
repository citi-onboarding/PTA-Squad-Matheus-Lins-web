import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { routes } from "./router";

// The sign-in, protected, and role routes are covered in auth-flow.test.tsx.
describe("application router", () => {
  it("renders the design system catalog without a session", () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ["/design-system"],
    });

    render(<RouterProvider router={router} />);

    expect(
      screen.getByRole("heading", {
        name: /área comercial/i,
      }),
    ).toBeInTheDocument();
  });

  it("renders the not-found route", () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ["/missing-route"],
    });

    render(<RouterProvider router={router} />);

    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
  });
});
