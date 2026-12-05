import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTable, StatusTimeline } from "../workspace-records";
import type { DataColumn } from "../workspace-records";

type Order = { id: number; customer: string; total: string };

const columns: DataColumn<Order>[] = [
  { key: "id", header: "Pedido", cell: (row) => `#${String(row.id)}` },
  { key: "customer", header: "Cliente", cell: (row) => row.customer },
  { key: "total", header: "Total", cell: (row) => row.total, numeric: true },
];
const rows: Order[] = [
  { id: 7, customer: "Instaladora Garanhuns Ltda", total: "R$ 569,70" },
  { id: 8, customer: "Eletro Recife Ltda", total: "R$ 1.500,00" },
];

describe("F09 DataTable (DESIGN.md responsive table/list)", () => {
  it("renders a captioned semantic table with headers, cells, and numeric alignment", () => {
    render(
      <DataTable
        caption="Pedidos"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
      />,
    );

    const table = screen.getByRole("table", { name: "Pedidos" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Pedido", "Cliente", "Total"]);
    const firstRow = within(table).getAllByRole("row")[1];
    expect(firstRow).toBeDefined();
    if (!firstRow) return;
    expect(
      within(firstRow)
        .getAllByRole("cell")
        .map((td) => td.textContent),
    ).toEqual(["#7", "Instaladora Garanhuns Ltda", "R$ 569,70"]);
    expect(within(firstRow).getByText("R$ 569,70")).toHaveClass(
      "text-right",
      "tabular-nums",
    );
    // From 768 px only; cards take over below.
    expect(table).toHaveClass("hidden", "md:table");
  });

  it("renders labelled cards below 768 px with every field", () => {
    render(
      <DataTable
        caption="Pedidos"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
      />,
    );

    const cards = screen.getByRole("list", { name: "Pedidos" });
    expect(cards).toHaveClass("md:hidden");
    const first = within(cards).getAllByRole("listitem")[0];
    expect(first).toBeDefined();
    if (!first) return;
    expect(within(first).getByText("Cliente")).toBeInTheDocument();
    expect(
      within(first).getByText("Instaladora Garanhuns Ltda"),
    ).toBeInTheDocument();
    expect(within(first).getByText("R$ 569,70")).toBeInTheDocument();
  });

  it("keeps the row action in both the table and the cards", () => {
    render(
      <DataTable
        caption="Pedidos"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowAction={(row) => <a href={`/pedidos/${String(row.id)}`}>Abrir</a>}
      />,
    );

    const table = screen.getByRole("table", { name: "Pedidos" });
    expect(within(table).getAllByRole("link", { name: "Abrir" })).toHaveLength(
      2,
    );
    const cards = screen.getByRole("list", { name: "Pedidos" });
    expect(within(cards).getAllByRole("link", { name: "Abrir" })).toHaveLength(
      2,
    );
  });
});

describe("F09 StatusTimeline (DESIGN.md status timeline)", () => {
  it("lists every change in order with title, time, who, and note", () => {
    render(
      <StatusTimeline
        label="Histórico do pedido"
        entries={[
          {
            key: "1",
            title: "Criado como Rascunho",
            timestamp: "02/12/2026 10:00",
            actor: "Marina Costa",
          },
          {
            key: "2",
            title: "Rascunho → Bloqueado por crédito",
            timestamp: "02/12/2026 10:05",
            actor: "Sistema",
            note: "Limite insuficiente.",
          },
        ]}
      />,
    );

    const list = screen.getByRole("list", { name: "Histórico do pedido" });
    const [first, second] = within(list).getAllByRole("listitem");
    expect(first).toHaveTextContent("Criado como Rascunho");
    expect(first).toHaveTextContent("02/12/2026 10:00");
    expect(first).toHaveTextContent("por Marina Costa");
    expect(second).toHaveTextContent("Rascunho → Bloqueado por crédito");
    expect(second).toHaveTextContent("por Sistema");
    expect(second).toHaveTextContent("Limite insuficiente.");
  });
});
