import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { expect, it } from "vitest";

const entries = import.meta.glob<{
  CommercialWorkspace: ComponentType<Fixture>;
}>("../commercial-workspace.tsx");
type Fixture = {
  state?: "loading" | "empty" | "error" | "offline" | "denied";
  width?: number;
  busy?: boolean;
  fieldError?: string;
  notice?: string;
  onRetry?: () => void;
  onRefresh?: () => void;
  onOpen?: () => void;
  rows?: { name: string; cents: number }[];
  credit?: { limitCents: number; usedCents: number; percent: number };
  history?: { label: string; timestamp: string }[];
};

async function show(fixture: Fixture) {
  const entry = entries["../commercial-workspace.tsx"];
  expect(
    entry,
    "commercial workspace must expose a fixture-driven composition",
  ).toBeDefined();
  const { CommercialWorkspace } = await entry!();
  render(<CommercialWorkspace {...fixture} />);
}

it("CW-02 retains the busy action name and associates the field error", async () => {
  let activations = 0;
  await show({
    busy: true,
    fieldError: "Informe um valor",
    onRefresh: () => {
      activations += 1;
    },
  });
  const action = screen.getByRole("button", { name: "Atualizar" });
  expect(action).toHaveAttribute("aria-busy", "true");
  await userEvent.click(action);
  expect(activations).toBe(0);
  const field = screen.getByRole("textbox", { name: "Busca" });
  expect(field).toHaveAccessibleDescription("Informe um valor");
});

it("CW-02 exposes tab selection and announces feedback", async () => {
  await show({ notice: "Dados atualizados", fieldError: "Informe um valor" });
  const tab = screen.getByRole("tab", { name: "Histórico" });
  await userEvent.click(tab);
  expect(tab).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("status")).toHaveTextContent("Dados atualizados");
  expect(screen.getByText("Informe um valor")).toBeVisible();
});

it.each([
  ["loading", /carregando/i],
  ["empty", /nenhum|sem resultados/i],
  ["error", /não foi possível/i],
  ["offline", /sem conexão/i],
  ["denied", /não tem acesso/i],
] as const)(
  "CW-03 labels %s and omits unavailable recovery",
  async (state, label) => {
    await show({ state, rows: [{ name: "Registro protegido", cents: 100 }] });
    expect(screen.getByText(label)).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /tente novamente/i }),
    ).toBeNull();
    if (state === "denied") {
      expect(screen.queryByText("Registro protegido")).toBeNull();
      expect(
        screen.queryByRole("button", { name: /abrir registro/i }),
      ).toBeNull();
    }
  },
);

it("CW-03 offers supplied recovery", async () => {
  let retries = 0;
  await show({
    state: "error",
    onRetry: () => {
      retries += 1;
    },
  });
  await userEvent.click(
    screen.getByRole("button", { name: /tente novamente/i }),
  );
  expect(retries).toBe(1);
});

it.each([390, 1440])(
  "CW-04 retains record data and action at %i px",
  async (width) => {
    await show({
      width,
      rows: [{ name: "Cliente exemplo", cents: 3500000 }],
      onOpen: () => {},
    });
    if (width > 390) {
      expect(
        within(screen.getByRole("table")).getByRole("columnheader", {
          name: "Valor",
        }),
      ).toBeVisible();
    } else {
      expect(screen.getByText(/valor/i)).toBeVisible();
    }
    expect(screen.getByText("Cliente exemplo")).toBeVisible();
    expect(screen.getByText(/35\.000,00/)).toBeVisible();
    expect(
      screen.getByRole("button", { name: /abrir registro/i }),
    ).toBeVisible();
  },
);

it("CW-01/CW-04 labels status, retains actual credit usage and preserves history", async () => {
  await show({
    credit: { limitCents: 10000, usedCents: 12500, percent: 125 },
    history: [{ label: "Bloqueado", timestamp: "28/11/2026" }],
  });
  expect(screen.getByText("Bloqueado")).toBeVisible();
  expect(screen.getByText(/125%/)).toBeVisible();
  expect(screen.getByText(/125,00/)).toBeVisible();
  expect(screen.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  expect(screen.getByText("28/11/2026")).toBeVisible();
});

it("CW-05 contains focus and restores it after Escape", async () => {
  await show({});
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Detalhes" });
  trigger.focus();
  await user.keyboard("{Enter}");
  const dialog = screen.getByRole("dialog");
  expect(dialog).toContainElement(document.activeElement as HTMLElement);
  for (let step = 0; step < 4; step += 1) {
    await user.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  }
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(trigger).toHaveFocus();
});
