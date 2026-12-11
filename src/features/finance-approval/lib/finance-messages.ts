import { ApiError } from "@/shared/lib/api/errors";
import { submissionOutcome } from "@/shared/lib/order-submission/submission-outcome";
import type { SubmissionOutcome } from "@/shared/lib/order-submission/submission-outcome";

/** The justification and the refusal reason the API accepts (1 to 500, trimmed). */
export const NOTE_MAX_LENGTH = 500;

/** The Portuguese text for each answer of a forward or refusal; never API text. */
function noteFailure(
  error: unknown,
  texts: Record<400 | 403 | 404 | 409 | "other", string>,
): string {
  const status = error instanceof ApiError ? error.status : undefined;
  if (status === 400 || status === 403 || status === 404 || status === 409)
    return texts[status];
  return texts.other;
}

export function forwardFailure(error: unknown): string {
  return noteFailure(error, {
    400: "Confira a justificativa e tente novamente.",
    403: "Você não tem permissão para encaminhar este pedido.",
    404: "Pedido não encontrado.",
    409: "Este pedido não está mais bloqueado por crédito.",
    other: "Não foi possível encaminhar o pedido. Tente novamente.",
  });
}

export const ALREADY_DECIDED = "Este pedido já foi decidido.";

export function refusalFailure(error: unknown): string {
  return noteFailure(error, {
    400: "Confira o motivo e tente novamente.",
    403: "Você não tem permissão para recusar pedidos.",
    404: "Pedido não encontrado.",
    409: ALREADY_DECIDED,
    other: "Não foi possível recusar o pedido. Tente novamente.",
  });
}

export type ApprovalResult =
  | {
      kind: "price-changed";
      outcome: Extract<SubmissionOutcome, { kind: "price-changed" }>;
    }
  | { kind: "message"; tone: "neutral" | "warning" | "error"; text: string };

export function approvalSuccess(id: number, erpOrderNumber: number) {
  return `Pedido #${String(id)} aprovado e enviado ao ERP com o número ${String(erpOrderNumber)}.`;
}

/** What a failed approval means for finance (spec: finance approves an order). */
export function approvalFailure(id: number, error: unknown): ApprovalResult {
  const message = (text: string, tone: "warning" | "error" = "error") =>
    ({ kind: "message", tone, text }) as const;
  // Finance cannot retry the send: the seller does it from the order (D4).
  if (error instanceof ApiError && error.status === 502)
    return message(
      `Pedido #${String(id)} aprovado, mas o envio ao ERP não foi confirmado. O vendedor pode tentar de novo pelo pedido.`,
      "warning",
    );
  if (error instanceof ApiError && error.status === 404)
    return message("Pedido não encontrado.");

  const outcome = submissionOutcome(error);
  switch (outcome.kind) {
    case "price-changed":
      return { kind: "price-changed", outcome };
    case "customer-inactive":
      return message("O cliente não está ativo no ERP.");
    case "invalid-product":
      return message("Um produto do pedido não está ativo no ERP.");
    case "erp-unavailable":
      return message("O ERP não respondeu. Tente aprovar de novo mais tarde.");
    case "refused":
      return message(`O ERP recusou o pedido. ${outcome.detail}`);
    case "conflict":
      return message(ALREADY_DECIDED);
    case "forbidden":
      return message("Você não tem permissão para aprovar pedidos.");
    default:
      return message("Não foi possível aprovar o pedido. Tente novamente.");
  }
}
