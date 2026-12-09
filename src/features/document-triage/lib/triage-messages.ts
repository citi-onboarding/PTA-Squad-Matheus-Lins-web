import { ApiError } from "@/shared/lib/api/errors";

/** The actions whose errors the triage explains (design D6). */
export type TriageAction =
  "upload" | "choose-customer" | "confirm-order" | "save-contract";

const NOT_FOUND = "Documento não encontrado";

const byStatus: Record<TriageAction, Partial<Record<number, string>>> = {
  upload: {
    400: "Não foi possível enviar este arquivo. Envie um PDF de até 10 MB.",
  },
  "choose-customer": {
    404: NOT_FOUND,
    409: "O cliente deste documento já foi escolhido.",
    422: "Este cliente não está entre as opções.",
  },
  "confirm-order": {
    404: NOT_FOUND,
    409: "Este documento já foi confirmado.",
    422: "Não foi possível abrir o pedido. Confira os códigos dos produtos e as quantidades.",
  },
  "save-contract": {
    400: "Confira os campos do contrato.",
    403: "Somente a gerente pode salvar contratos.",
    404: "Cliente não encontrado. Confira o código.",
    409: "Já existe um contrato com este número.",
  },
};

const fallback: Record<TriageAction, string> = {
  upload: "Não foi possível enviar o arquivo. Tente de novo.",
  "choose-customer": "Não foi possível escolher o cliente. Tente de novo.",
  "confirm-order": "Não foi possível abrir o pedido. Tente de novo.",
  "save-contract": "Não foi possível salvar o contrato. Tente de novo.",
};

/** The Portuguese message for an action's error; never the API's text. */
export function triageErrorMessage(
  action: TriageAction,
  error: unknown,
): string {
  return (
    (error instanceof ApiError ? byStatus[action][error.status] : undefined) ??
    fallback[action]
  );
}
