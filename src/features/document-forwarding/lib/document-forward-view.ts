import { ApiError } from "@/shared/lib/api/errors";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import type {
  DocumentForwarded,
  ForwardDestination,
} from "../types/document-forward";

/** The API limit of a forward note (backend F24). */
export const NOTE_MAX_LENGTH = 500;

export const destinationLabels: Record<ForwardDestination, string> = {
  FINANCE: "Financeiro",
  MANAGER: "Gerente",
};

/** "Encaminhado para Gerente por Patrícia Lins em 06/12/2026 às 14:30". */
export function forwardedText(forwarded: DocumentForwarded): string {
  const when = formatRecifeDateTime(parseAbsolute(forwarded.at));
  return `Encaminhado para ${destinationLabels[forwarded.to]} por ${forwarded.byName} em ${when}`;
}

/** "Encaminhado por Patrícia Lins em 06/12/2026 às 14:30". */
export function receivedText(byName: string, at: string): string {
  return `Encaminhado por ${byName} em ${formatRecifeDateTime(parseAbsolute(at))}`;
}

export function noteError(note: string): string | undefined {
  return note.trim().length > NOTE_MAX_LENGTH
    ? `A nota pode ter até ${String(NOTE_MAX_LENGTH)} caracteres.`
    : undefined;
}

/** A conflict: the document was already forwarded (or is no longer OTHER). */
export function isConflict(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409;
}

/** The Portuguese message of a failed forward; never the API's own text. */
export function forwardErrorMessage(error: unknown): string {
  return isConflict(error)
    ? "Este documento já foi encaminhado."
    : "Não foi possível encaminhar. Tente de novo.";
}
