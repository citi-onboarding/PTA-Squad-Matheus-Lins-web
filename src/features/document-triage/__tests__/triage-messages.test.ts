import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import { triageErrorMessage } from "../lib/triage-messages";
import type { TriageAction } from "../lib/triage-messages";

/** An API error whose own text is English and must never be shown. */
const apiError = (status: number) =>
  new ApiError("An item is still for review", {
    status,
    url: "http://localhost:3001/documents/42",
    body: { status, detail: "An item is still for review" },
  });

const network = new TypeError("Failed to fetch");
const contract = new ApiContractError("API response did not match", {
  status: 200,
  url: "http://localhost:3001/documents/42",
  body: {},
  issues: [],
});

describe("F18–F20 messages in Portuguese only (design D6)", () => {
  it.each<[TriageAction, number, string]>([
    [
      "upload",
      400,
      "Não foi possível enviar este arquivo. Envie um PDF de até 10 MB.",
    ],
    ["choose-customer", 409, "O cliente deste documento já foi escolhido."],
    ["choose-customer", 422, "Este cliente não está entre as opções."],
    ["choose-customer", 404, "Documento não encontrado"],
    ["confirm-order", 409, "Este documento já foi confirmado."],
    [
      "confirm-order",
      422,
      "Não foi possível abrir o pedido. Confira os códigos dos produtos e as quantidades.",
    ],
    ["confirm-order", 404, "Documento não encontrado"],
    ["save-contract", 409, "Já existe um contrato com este número."],
    ["save-contract", 404, "Cliente não encontrado. Confira o código."],
    ["save-contract", 400, "Confira os campos do contrato."],
    ["save-contract", 403, "Somente a gerente pode salvar contratos."],
  ])("explains %s %i", (action, status, message) => {
    expect(triageErrorMessage(action, apiError(status))).toBe(message);
  });

  it.each<[TriageAction, string]>([
    ["upload", "Não foi possível enviar o arquivo. Tente de novo."],
    ["choose-customer", "Não foi possível escolher o cliente. Tente de novo."],
    ["confirm-order", "Não foi possível abrir o pedido. Tente de novo."],
    ["save-contract", "Não foi possível salvar o contrato. Tente de novo."],
  ])(
    "falls back to the generic message of %s for a server, network, or contract error",
    (action, message) => {
      for (const error of [
        apiError(500),
        apiError(422 + 100),
        network,
        contract,
      ])
        expect(triageErrorMessage(action, error)).toBe(message);
    },
  );

  it("never repeats the API's own text", () => {
    for (const action of [
      "upload",
      "choose-customer",
      "confirm-order",
      "save-contract",
    ] as const)
      for (const status of [400, 403, 404, 409, 422, 500])
        expect(triageErrorMessage(action, apiError(status))).not.toContain(
          "review",
        );
  });
});
