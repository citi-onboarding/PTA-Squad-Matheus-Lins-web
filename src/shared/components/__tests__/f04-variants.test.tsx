import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import {
  Alert,
  Button,
  Input,
  StatusBadge,
  Toast,
} from "../workspace-controls";
import { Card } from "../workspace-records";

it("exposes an interactive card as a keyboard-operable action", async () => {
  const onActivate = vi.fn();
  const props = { onActivate };
  render(<Card {...props}>Abrir detalhes</Card>);
  await userEvent.tab();
  expect(screen.getByRole("button", { name: "Abrir detalhes" })).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  expect(onActivate).toHaveBeenCalledOnce();
});

it("announces an error toast and provides a dismiss action", async () => {
  const onDismiss = vi.fn();
  const props = { tone: "error" as const, onDismiss };
  render(<Toast {...props}>Falha na atualização</Toast>);
  expect(screen.getByRole("alert")).toHaveTextContent("Falha na atualização");
  await userEvent.click(
    screen.getByRole("button", { name: "Dispensar aviso" }),
  );
  expect(onDismiss).toHaveBeenCalledOnce();
});

it.each(["warning", "neutral"] as const)(
  "exposes a %s banner without announcing it as an error",
  (tone) => {
    const props = { tone };
    render(<Alert {...props}>Aviso do portal</Alert>);
    expect(screen.getByRole("status")).toHaveTextContent("Aviso do portal");
  },
);

it("supports disabled and read-only fields with independent help", () => {
  const disabled = { disabled: true };
  const readOnly = { readOnly: true, hint: "Valor fornecido pelo ERP" };
  render(
    <>
      <Input label="Bloqueado" {...disabled} />
      <Input label="Valor" {...readOnly} />
    </>,
  );
  expect(screen.getByRole("textbox", { name: "Bloqueado" })).toBeDisabled();
  const field = screen.getByRole("textbox", { name: "Valor" });
  expect(field).toHaveAttribute("readonly");
  expect(field).toHaveAccessibleDescription("Valor fornecido pelo ERP");
});

it("supports a tertiary button with its own visual treatment", () => {
  const props = { variant: "tertiary" as const };
  render(<Button {...props}>Voltar</Button>);
  expect(screen.getByRole("button", { name: "Voltar" })).toHaveClass(
    "bg-transparent",
  );
});

it("presents an explicitly supplied informational status", () => {
  const props = { tone: "info" as const };
  render(<StatusBadge {...props} label="Enviando" />);
  expect(screen.getByText("Enviando")).toHaveClass("bg-info-surface");
});
