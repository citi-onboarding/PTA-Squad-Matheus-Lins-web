import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientProvider } from "@/shared/lib/api/api-client-context";
import { createBrowserApiClient } from "@/shared/lib/api/client";
import {
  clearSessionToken,
  setSessionToken,
} from "@/shared/lib/auth/session-token";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ForwardBlock } from "../components/forward-block";
import type { OtherDocument } from "../types/document-forward";

const API = "http://localhost:3001";
const SUMMARY =
  "Reclamação de entrega: a entrega de ontem chegou com 3 caixas avariadas.";

const pending = (
  suggestion: OtherDocument["suggestion"] = {
    to: "FINANCE",
    reason: "Trata de cobrança de frete.",
  },
): OtherDocument => ({ summary: SUMMARY, suggestion, forwarded: null });

/** Bodies the forward received. */
let forwardCalls: { id: string; body: unknown }[];
/** A status the next forward answers with instead of 201. */
let forwardFailure: 409 | 500 | null;

beforeEach(() => {
  forwardCalls = [];
  forwardFailure = null;
  server.use(
    http.post(`${API}/documents/:id/forward`, async ({ request, params }) => {
      const body = (await request.json()) as { to: string };
      forwardCalls.push({ id: String(params.id), body });
      if (forwardFailure)
        return HttpResponse.json(
          {
            status: forwardFailure,
            detail: "The document was already forwarded.",
          },
          { status: forwardFailure },
        );
      // 17:30Z is 14:30 in Recife.
      return HttpResponse.json(
        {
          to: body.to,
          byName: "Patrícia Lins",
          at: "2026-12-06T17:30:00.000Z",
        },
        { status: 201 },
      );
    }),
  );
});

afterEach(() => {
  clearSessionToken();
});

function renderBlock(other: OtherDocument, onForwarded = vi.fn()) {
  setSessionToken("token-seller");
  const queryClient = createQueryClient();
  const client = createBrowserApiClient({ baseUrl: API });
  const tree = (current: OtherDocument) => (
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={client}>
        <ForwardBlock
          documentId={12}
          other={current}
          onForwarded={onForwarded}
        />
      </ApiClientProvider>
    </QueryClientProvider>
  );
  const { rerender } = render(tree(other));
  return {
    user: userEvent.setup(),
    onForwarded,
    /** The host passes the document it read again. */
    showAgain: (current: OtherDocument) => rerender(tree(current)),
  };
}

const destination = (name: "Financeiro" | "Gerente") =>
  screen.getByRole("radio", { name });

describe("F24 / US-024 the forward block of an OTHER document", () => {
  it("shows the summary and preselects the suggested destination with its reason", () => {
    renderBlock(pending());

    expect(screen.getByText(SUMMARY)).toBeVisible();
    expect(destination("Financeiro")).toBeChecked();
    expect(destination("Gerente")).not.toBeChecked();
    expect(screen.getByText(/Trata de cobrança de frete\./)).toBeVisible();
  });

  it("selects nothing without a suggestion and asks for a destination before sending", async () => {
    const { user } = renderBlock(pending(null));

    expect(destination("Financeiro")).not.toBeChecked();
    expect(destination("Gerente")).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: "Encaminhar" }));

    expect(await screen.findByText("Escolha o destino.")).toBeVisible();
    expect(forwardCalls).toEqual([]);
  });

  it("forwards to Gerente with a note and shows who and when", async () => {
    const { user, onForwarded } = renderBlock(pending());

    await user.click(destination("Gerente"));
    await user.type(
      screen.getByRole("textbox", { name: "Nota (opcional)" }),
      "Ver com a logística.",
    );
    await user.click(screen.getByRole("button", { name: "Encaminhar" }));

    expect(
      await screen.findByText(
        "Encaminhado para Gerente por Patrícia Lins em 06/12/2026 às 14:30",
      ),
    ).toBeVisible();
    expect(forwardCalls).toEqual([
      { id: "12", body: { to: "MANAGER", note: "Ver com a logística." } },
    ]);
    expect(screen.queryByRole("button", { name: "Encaminhar" })).toBeNull();
    expect(onForwarded).toHaveBeenCalledTimes(1);
  });

  it("forwards with the keyboard only", async () => {
    const { user } = renderBlock(pending(null));

    await user.tab();
    expect(destination("Financeiro")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(destination("Gerente")).toBeChecked();
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "Encaminhar" })).toHaveFocus();
    await user.keyboard("{Enter}");

    await waitFor(() =>
      expect(forwardCalls).toEqual([
        { id: "12", body: { to: "MANAGER", note: null } },
      ]),
    );
  });

  it("shows a forwarded document without the form", () => {
    renderBlock({
      summary: SUMMARY,
      suggestion: { to: "FINANCE", reason: "Trata de cobrança de frete." },
      forwarded: {
        to: "FINANCE",
        byName: "Marina Costa",
        at: "2026-12-05T12:00:00.000Z",
      },
    });

    expect(
      screen.getByText(
        "Encaminhado para Financeiro por Marina Costa em 05/12/2026 às 09:00",
      ),
    ).toBeVisible();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("button", { name: "Encaminhar" })).toBeNull();
  });

  it("says the document was already forwarded on a conflict and asks the host to refresh", async () => {
    forwardFailure = 409;
    const { user, onForwarded } = renderBlock(pending());

    await user.click(screen.getByRole("button", { name: "Encaminhar" }));

    expect(
      await screen.findByText("Este documento já foi encaminhado."),
    ).toBeVisible();
    expect(onForwarded).toHaveBeenCalledTimes(1);
  });

  it("keeps the conflict message once the reread document shows who forwarded it (2026-12-10)", async () => {
    forwardFailure = 409;
    const { user, showAgain } = renderBlock(pending());

    await user.click(screen.getByRole("button", { name: "Encaminhar" }));
    await screen.findByText("Este documento já foi encaminhado.");
    showAgain({
      ...pending(),
      forwarded: {
        to: "MANAGER",
        byName: "Marina Costa",
        at: "2026-12-06T17:30:00.000Z",
      },
    });

    expect(
      screen.getByText(
        "Encaminhado para Gerente por Marina Costa em 06/12/2026 às 14:30",
      ),
    ).toBeVisible();
    expect(
      screen.getByText("Este documento já foi encaminhado."),
    ).toBeVisible();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("button", { name: "Encaminhar" })).toBeNull();
  });

  it("keeps the form and never shows the API text on another failure", async () => {
    forwardFailure = 500;
    const { user, onForwarded } = renderBlock(pending());

    await user.type(
      screen.getByRole("textbox", { name: "Nota (opcional)" }),
      "Urgente",
    );
    await user.click(screen.getByRole("button", { name: "Encaminhar" }));

    expect(
      await screen.findByText("Não foi possível encaminhar. Tente de novo."),
    ).toBeVisible();
    expect(screen.queryByText(/already forwarded/)).toBeNull();
    expect(
      screen.getByRole("textbox", { name: "Nota (opcional)" }),
    ).toHaveValue("Urgente");
    expect(onForwarded).not.toHaveBeenCalled();
  });

  it("does not send a note over 500 characters and explains the limit", async () => {
    const { user } = renderBlock(pending());
    const note = screen.getByRole("textbox", { name: "Nota (opcional)" });

    await user.click(note);
    await user.paste("a".repeat(501));
    await user.click(screen.getByRole("button", { name: "Encaminhar" }));

    expect(
      await screen.findByText("A nota pode ter até 500 caracteres."),
    ).toBeVisible();
    expect(forwardCalls).toEqual([]);
  });
});
