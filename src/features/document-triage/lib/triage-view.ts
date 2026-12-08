/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
import type {
  DocumentDetail,
  DocumentStatus,
  DocumentType,
} from "../types/document";

/** The largest file the API accepts: 10 MB (backend MAX_DOCUMENT_BYTES). */
export const MAX_DOCUMENT_BYTES = 10_485_760;

/** The backend's Portuguese run error for the AI spending cap. */
export const SPENDING_LIMIT_ERROR = "Limite de gasto de IA atingido";

/** What the detail shows for a document (design D5). */
export type TriageState =
  | { kind: "processing" }
  | { kind: "unreadable" }
  | { kind: "spending-limit" }
  | { kind: "failed" }
  | { kind: "result" };

/** "Pedido", "Contrato", "Outro", or "Ainda não classificado". */
export function typeLabel(_type: DocumentType | null): string {
  throw new Error("Not implemented");
}

/** The status as the person reads it, for example "Pronto para revisão". */
export function statusLabel(_status: DocumentStatus): string {
  throw new Error("Not implemented");
}

/** Why a chosen file cannot be sent, or null when it can (F18). */
export function fileProblem(_file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  throw new Error("Not implemented");
}

/** The state of the triage, from the status and the latest run. */
export function triageState(_document: DocumentDetail): TriageState {
  throw new Error("Not implemented");
}

/** Text found in the document that was not followed (RN-19). */
export function notesOf(_document: DocumentDetail): string[] {
  throw new Error("Not implemented");
}

/** Whether the detail must ask again on its own (design D3). */
export function isProcessing(_status: DocumentStatus): boolean {
  throw new Error("Not implemented");
}
