import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { CreditProgress } from "../credit-progress";
import { recordStyles } from "../record-styles";
import {
  Button,
  Input,
  Modal,
  Select,
  StatusBadge,
  Toast,
} from "../workspace-controls";
import { Card, DataTable, StatusTimeline } from "../workspace-records";

// MR2-03: the shared controls present the v2 visual contract through named
// tokens (DESIGN.md v2) and keep the behaviour CW-02 and CW-05 already test.

describe("MR2-03 pill actions with their states", () => {
  it("draws the primary action as a yellow pill that lifts, glows, and presses", () => {
    render(<Button>Enviar pedido</Button>);
    expect(screen.getByRole("button", { name: "Enviar pedido" })).toHaveClass(
      "rounded-button",
      "bg-primary",
      "text-on-primary",
      "hover:shadow-glow-primary-hover",
      "active:scale-96",
    );
  });

  it("draws the secondary action as a pill with the full control border that turns yellow", () => {
    render(<Button variant="secondary">Atualizar</Button>);
    const action = screen.getByRole("button", { name: "Atualizar" });
    expect(action).toHaveClass(
      "rounded-button",
      "border-control-border",
      "hover:bg-primary-tint",
      "hover:border-primary",
      "hover:text-primary",
    );
    expect(action.className).not.toMatch(/border-control-border\//);
  });

  it("draws the tertiary action as a transparent pill link", () => {
    render(<Button variant="tertiary">Voltar</Button>);
    expect(screen.getByRole("button", { name: "Voltar" })).toHaveClass(
      "rounded-button",
      "bg-transparent",
      "text-text-accent",
    );
  });

  it("keeps a busy pill named and blocked, and a disabled pill in the disabled style", async () => {
    const onClick = vi.fn();
    render(
      <>
        <Button busy onClick={onClick}>
          Enviando…
        </Button>
        <Button disabled>Indisponível</Button>
      </>,
    );
    const busy = screen.getByRole("button", { name: "Enviando…" });
    await userEvent.click(busy);
    expect(onClick).not.toHaveBeenCalled();
    expect(busy).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Indisponível" })).toHaveClass(
      "rounded-button",
      "disabled:bg-neutral-surface",
    );
  });
});

describe("MR2-03 field boundary and focus", () => {
  it("draws a field with the full-opacity control border and the yellow focus halo", () => {
    render(<Input label="Buscar cliente" />);
    const field = screen.getByRole("textbox", { name: "Buscar cliente" });
    expect(field).toHaveClass(
      "rounded-control-v2",
      "border-control-border",
      "focus:border-primary",
      "focus:ring-4",
      "focus:ring-primary-ring",
    );
    expect(field.className).not.toMatch(/border-control-border\//);
  });

  it("draws an invalid field with the error border and surface, keeping its label and message", () => {
    render(<Input label="Quantidade" error="Informe um número inteiro" />);
    const field = screen.getByRole("textbox", { name: "Quantidade" });
    expect(field).toHaveClass("border-error", "bg-error-surface");
    expect(field).toHaveAccessibleDescription("Informe um número inteiro");
  });

  it("draws a select like a field", () => {
    render(
      <Select
        label="Status"
        value=""
        options={[{ value: "", label: "Todos" }]}
        onChange={() => {}}
      />,
    );
    const select = screen.getByRole("combobox", { name: "Status" });
    expect(select).toHaveClass(
      "rounded-control-v2",
      "border-control-border",
      "focus:border-primary",
      "focus:ring-primary-ring",
    );
  });
});

describe("MR2-03 glass surfaces", () => {
  it("draws a card as glass with the hairline, blur, and card shadow", () => {
    render(<Card>Resumo</Card>);
    expect(screen.getByText("Resumo")).toHaveClass(
      "rounded-card-v2",
      "border-hairline",
      "backdrop-blur-glass",
      "shadow-card",
    );
  });

  it("gives an interactive card a visible control border", () => {
    render(<Card onActivate={() => {}}>Abrir</Card>);
    expect(screen.getByRole("button", { name: "Abrir" })).toHaveClass(
      "rounded-card-v2",
      "border-control-border",
      "hover:border-primary/35",
    );
  });
});

describe("MR2-03 floating feedback is announced", () => {
  it("shows a toast as a glass-strong pill with the yellow border, announced politely and dismissible", async () => {
    const onDismiss = vi.fn();
    render(<Toast onDismiss={onDismiss}>Pedido enviado ao ERP</Toast>);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Pedido enviado ao ERP");
    expect(status.parentElement).toHaveClass(
      "rounded-pill",
      "bg-glass-strong",
      "border-primary",
      "shadow-toast",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Dispensar aviso" }),
    );
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("opens a glass-strong dialog that closes with Escape and returns the focus", async () => {
    function Opener() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Ver preços
          </button>
          {open && (
            <Modal title="Preços atualizados" onClose={() => setOpen(false)}>
              <p>Os preços mudaram.</p>
            </Modal>
          )}
        </>
      );
    }
    render(<Opener />);
    const trigger = screen.getByRole("button", { name: "Ver preços" });
    await userEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Preços atualizados" });
    expect(dialog).toHaveClass(
      "rounded-dialog-v2",
      "bg-glass-strong",
      "border-primary/25",
      "shadow-floating",
    );
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});

describe("MR2-03 status badges as labelled pills", () => {
  it.each([
    ["Ativo", "success"],
    ["Bloqueado", "error"],
    ["Rascunho", "neutral"],
    ["Enviando", "info"],
    ["Bloqueado por crédito", "warning"],
  ] as const)("shows %s as a %s pill", (label, tone) => {
    render(<StatusBadge label={label} tone={tone} />);
    expect(screen.getByText(label)).toHaveClass(
      "rounded-pill",
      "text-chip",
      `bg-${tone}-surface`,
      `text-${tone}`,
    );
  });
});

describe("MR2-03 records become glass cards on narrow screens", () => {
  const rows = [
    { id: 7, customer: "Instaladora Garanhuns Ltda", total: "R$ 569,70" },
  ];
  const columns = [
    {
      key: "id",
      header: "Pedido",
      cell: (row: (typeof rows)[number]) => `#${row.id}`,
    },
    {
      key: "customer",
      header: "Cliente",
      cell: (row: (typeof rows)[number]) => row.customer,
    },
    {
      key: "total",
      header: "Total",
      numeric: true,
      cell: (row: (typeof rows)[number]) => row.total,
    },
  ];

  it("wraps the table in the v2 frame and keeps it from 768 px", () => {
    render(
      <DataTable
        caption="Pedidos"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
      />,
    );
    const table = screen.getByRole("table", { name: "Pedidos" });
    expect(table).toHaveClass("hidden", "md:table");
    expect(table.parentElement).toHaveClass("rounded-table", "border-hairline");
  });

  it("rules the header in lavender and bars the hovered row in yellow", () => {
    render(
      <DataTable
        caption="Pedidos"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowAction={() => <button type="button">Abrir</button>}
      />,
    );
    const table = screen.getByRole("table", { name: "Pedidos" });
    // The action column too, so the header band and its rule reach the edge.
    expect(
      within(table).getByRole("columnheader", { name: "Ações" }),
    ).toBeInTheDocument();
    for (const header of within(table).getAllByRole("columnheader"))
      expect(header).toHaveClass("border-b", "border-text-accent/40");
    const [, firstRow] = within(table).getAllByRole("row");
    expect(firstRow).toHaveClass(
      "hover:bg-primary/7",
      "hover:[&>td:first-child]:shadow-[inset_3px_0_0_var(--color-primary)]",
    );
    // Screens that render their own table take the same surfaces.
    expect(recordStyles.headerCell).toContain("border-text-accent/40");
  });

  it("turns each row into a glass card with a 40 % label column and every field", () => {
    render(
      <DataTable
        caption="Pedidos"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
      />,
    );
    const card = within(
      screen.getByRole("list", { name: "Pedidos" }),
    ).getAllByRole("listitem")[0];
    expect(card).toHaveClass(
      "rounded-card-compact",
      "border-hairline",
      "backdrop-blur-glass",
    );
    expect(card?.querySelector("dl")).toHaveClass(
      "grid-cols-[40%_minmax(0,1fr)]",
    );
    expect(
      within(card as HTMLElement).getByText("R$ 569,70"),
    ).toBeInTheDocument();
  });
});

describe("MR2-03 credit bar and timeline", () => {
  it("fills the credit bar with the energy gradient and its glow on a pill track", () => {
    render(<CreditProgress percent={42} className="h-2.5" />);
    const bar = screen.getByRole("progressbar", {
      name: "Utilização do crédito",
    });
    expect(bar).toHaveAttribute("aria-valuenow", "42");
    expect(bar.firstElementChild).toHaveClass(
      "bg-(image:--gradient-energy-fill)",
      "shadow-glow-credit",
    );
  });

  it("marks the latest status with a yellow dot and the others with hollow lavender dots, keeping the text", () => {
    render(
      <StatusTimeline
        label="Histórico do pedido"
        entries={[
          {
            key: "1",
            title: "Rascunho criado",
            timestamp: "01/12/2026 às 09:00",
            actor: "Patrícia Lins",
          },
          {
            key: "2",
            title: "Enviado ao ERP",
            timestamp: "01/12/2026 às 09:05",
            actor: "Sistema",
          },
        ]}
      />,
    );
    const [first, latest] = within(
      screen.getByRole("list", { name: "Histórico do pedido" }),
    ).getAllByRole("listitem");
    const dot = (item?: HTMLElement) =>
      item?.querySelector('[aria-hidden="true"]');
    expect(dot(first)).toHaveClass("border-control-border", "bg-transparent");
    expect(dot(latest)).toHaveClass("bg-primary", "shadow-glow-dot");
    expect(latest).toHaveTextContent("Enviado ao ERP");
    expect(latest).toHaveTextContent("por Sistema");
  });
});
