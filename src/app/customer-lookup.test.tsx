import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { routes } from "./router";

const customerPath = "/design-system/ficha";

function renderCustomer(scenario = "") {
  const router = createMemoryRouter(routes, {
    initialEntries: [
      scenario ? `${customerPath}?cenario=${scenario}` : customerPath,
    ],
  });
  render(<RouterProvider router={router} />);
}

describe("customer record route", () => {
  it("CR-01 exposes the captured customer identity and commercial attributes", () => {
    renderCustomer();

    expect(
      screen.getByRole("heading", { name: "Instaladora Garanhuns Ltda" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Clientes" })).toBeVisible();
    expect(screen.getByText(/C0016/)).toBeVisible();
    expect(screen.getByText(/46\.042\.350\/0001-11/)).toBeVisible();
    expect(screen.getByText("Segmento")).toBeVisible();
    expect(screen.getByText("Instaladora", { exact: true })).toBeVisible();
    expect(screen.getByText("Cidade/UF")).toBeVisible();
    expect(screen.getByText("Natal/RN")).toBeVisible();
    expect(screen.getByText("Vendedor", { selector: "dt" })).toBeVisible();
    expect(screen.getAllByText("Patrícia Lins").length).toBeGreaterThan(0);
    expect(screen.getByText("Status no ERP")).toBeVisible();
    expect(screen.getAllByText("Ativo")).toHaveLength(2);
  });

  it("CR-01 presents each captured credit amount in BRL", () => {
    renderCustomer();

    expect(
      screen.getByText("Limite disponível", { exact: true }),
    ).toBeVisible();
    expect(
      screen.getByText("Limite de crédito", { exact: true }),
    ).toBeVisible();
    expect(screen.getByText(/em aberto/i)).toBeVisible();
    expect(screen.getByText(/vencido$/i)).toBeVisible();
    expect(screen.getByText(/^(?:=\s*)?disponível$/i)).toBeVisible();
    expect(screen.getAllByText(/R\$\s*41\.479,62/)).toHaveLength(2);
    expect(screen.getByText(/R\$\s*52\.000,00/)).toBeVisible();
    expect(screen.getByText(/R\$\s*10\.520,38/)).toBeVisible();
    expect(screen.getByText(/R\$\s*0,00/)).toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAccessibleName(/crédito/i);
  });

  it("CR-02 exposes the three named actions of the active customer", () => {
    renderCustomer();

    expect(
      screen.getByRole("button", { name: /atualizar do erp/i }),
    ).toBeEnabled();
    expect(
      screen.getByText("Novo pedido", { exact: false, selector: "button, a" }),
    ).toBeVisible();
    expect(
      screen.getByText("Subir documento na triagem", { selector: "button, a" }),
    ).toBeVisible();
  });

  it("CR-03 gives risk evidence, freshness and an explicit empty overdue state", () => {
    renderCustomer();

    expect(screen.getByText("Risco alto")).toBeVisible();
    expect(screen.getByText(/comprou 62% menos/i)).toBeVisible();
    expect(screen.getByText(/02\/09\/2026/)).toBeVisible();
    expect(screen.getByText(/16\/11\/2026/)).toBeVisible();
    expect(screen.getByText(/exemplo ilustrativo/i)).toBeVisible();
    expect(screen.getAllByText(/19\/11\/2026\s+14:02/).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByRole("heading", { name: "Títulos vencidos" }),
    ).toBeVisible();
    expect(screen.getByText("Nenhum título vencido.")).toBeVisible();
  });

  it("CR-03 preserves the number, date, status and value of the portal order", () => {
    renderCustomer();

    expect(
      screen.getByRole("heading", { name: "Pedidos deste cliente no portal" }),
    ).toBeVisible();
    expect(screen.getByText("#1033")).toBeVisible();
    expect(screen.getByText("13/11/2026")).toBeVisible();
    expect(screen.getByText("Recusado")).toBeVisible();
    expect(screen.getByText(/R\$\s*3\.594,00/)).toBeVisible();
  });
});

describe("customer record supplied states", () => {
  it.each([
    ["bloqueado", "Bloqueado"],
    ["inativo", "Inativo"],
  ])(
    "CR-02 disallows new orders with a visible reason for %s",
    (scenario, status) => {
      renderCustomer(scenario);

      expect(screen.getAllByText(status).length).toBeGreaterThan(0);
      const action = screen.getByRole("button", { name: "Novo pedido" });
      expect(action).toBeDisabled();
      expect(action).toHaveAccessibleDescription(/cliente/i);
      expect(screen.getByText(/novo pedido indisponível/i)).toBeVisible();
    },
  );

  it("CR-02 hides protected record data and actions on denied access", () => {
    renderCustomer("sem-acesso");

    expect(screen.getByRole("alert")).toHaveTextContent(/acesso/i);
    expect(
      screen.queryByText("Instaladora Garanhuns Ltda"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Novo pedido" }),
    ).not.toBeInTheDocument();
  });

  it("CR-01 distinguishes an unavailable amount from zero", () => {
    renderCustomer("sem-valor");

    expect(screen.getAllByText("Indisponível").length).toBeGreaterThan(0);
    expect(screen.getByText(/R\$\s*0,00/)).toBeVisible();
  });

  it("CR-03 preserves the last snapshot when the ERP fails", () => {
    renderCustomer("erp-indisponivel");

    expect(screen.getByRole("alert")).toHaveTextContent(
      /dados desatualizados/i,
    );
    expect(screen.getAllByText(/19\/11\/2026\s+14:02/).length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByText(/R\$\s*41\.479,62/)).toHaveLength(2);
  });

  it("CR-03 presents overdue amounts, dates and days past due", () => {
    renderCustomer("titulos-vencidos");

    expect(
      screen.getByRole("heading", { name: "Títulos vencidos" }),
    ).toBeVisible();
    expect(screen.getByText("Vencimento", { selector: "th" })).toBeVisible();
    expect(
      screen.getByText("Dias de atraso", { selector: "th" }),
    ).toBeVisible();
    expect(screen.getByText("10/11/2026")).toBeVisible();
    const table = screen.getByRole("table", { name: "Títulos vencidos" });
    expect(within(table).getByText(/R\$\s*1\.250,00/)).toBeVisible();
    expect(within(table).getByText("9", { selector: "td" })).toBeVisible();
  });

  it("CR-02 explains the visual-only order action and restores focus", async () => {
    renderCustomer();
    const user = userEvent.setup();

    const action = screen.getByRole("button", { name: "Novo pedido" });
    await user.click(action);
    expect(screen.getByRole("dialog", { name: "Novo pedido" })).toBeVisible();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(action).toHaveFocus();
  });
});

it("uses the Midnight Radiance error tone for a blocked customer", () => {
  renderCustomer("bloqueado");

  expect(
    screen
      .getAllByText("Bloqueado")
      .some((item) => item.classList.contains("bg-error-surface")),
  ).toBe(true);
});
