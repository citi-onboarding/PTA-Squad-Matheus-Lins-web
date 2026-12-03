import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { MobileActionBar } from "../workspace-records";

it("F05 keeps a fixed mobile action bar at the bottom as a labelled region", () => {
  render(
    <MobileActionBar fixed label="Resumo do pedido">
      Total
    </MobileActionBar>,
  );

  const bar = screen.getByRole("region", { name: "Resumo do pedido" });
  expect(bar).toHaveTextContent("Total");
  // DESIGN.md: fixed only where specified, and only below the side-box width.
  expect(bar).toHaveClass("fixed", "bottom-0", "lg:hidden");
});

it("keeps the default mobile action bar in the page flow", () => {
  render(<MobileActionBar>Ações</MobileActionBar>);

  expect(screen.getByText("Ações")).not.toHaveClass("fixed");
});

it("F05 reserves the fixed bar height as scroll padding so focus is never covered", () => {
  const { unmount } = render(
    <MobileActionBar fixed label="Resumo do pedido">
      Total
    </MobileActionBar>,
  );

  expect(document.documentElement.style.scrollPaddingBottom).not.toBe("");
  unmount();
  expect(document.documentElement.style.scrollPaddingBottom).toBe("");
});
