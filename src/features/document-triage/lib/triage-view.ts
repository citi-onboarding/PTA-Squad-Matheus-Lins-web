import { parseAbsolute } from "@/shared/lib/datetime";

import type {
  AgentRun,
  DocumentDetail,
  DocumentStatus,
  DocumentType,
} from "../types/document";

/** The largest file the API accepts: 10 MB (backend MAX_DOCUMENT_BYTES). */
export const MAX_DOCUMENT_BYTES = 10_485_760;

/** The backend's Portuguese run error for the AI spending cap. */
export const SPENDING_LIMIT_ERROR = "Limite de gasto de IA atingido";

/** How the backend agent's error starts when the answer stayed out of format (US-023). */
export const INVALID_ANSWER_PREFIX = "Invalid AI answer:";

/** What the detail shows for a document (design D5). */
export type TriageState =
  | { kind: "processing" }
  | { kind: "unreadable" }
  | { kind: "spending-limit" }
  | { kind: "invalid-answer" }
  | { kind: "failed" }
  | { kind: "result" };

const typeLabels: Record<DocumentType, string> = {
  ORDER: "Pedido",
  CONTRACT: "Contrato",
  OTHER: "Outro",
};

const statusLabels: Record<DocumentStatus, string> = {
  RECEIVED: "Na fila",
  PROCESSING: "Processando",
  DONE: "Pronto para revisão",
  UNREADABLE: "Não lido",
  FAILED: "Falhou",
};

/** "Pedido", "Contrato", "Outro", or "Ainda não classificado". */
export function typeLabel(type: DocumentType | null): string {
  return type ? typeLabels[type] : "Ainda não classificado";
}

/** The status as the person reads it, for example "Pronto para revisão". */
export function statusLabel(status: DocumentStatus): string {
  return statusLabels[status];
}

/** Why a chosen file cannot be sent, or null when it can (F18). */
export function fileProblem(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  const isPdf = file.type
    ? file.type === "application/pdf"
    : /\.pdf$/i.test(file.name);
  if (!isPdf) return "Envie um arquivo PDF.";
  if (file.size > MAX_DOCUMENT_BYTES) return "O arquivo passa de 10 MB.";
  return null;
}

/** The run that started last, whatever the order of the list. */
function latest(
  runs: readonly AgentRun[],
  at: (run: AgentRun) => string | null,
): AgentRun | undefined {
  let found: AgentRun | undefined;
  let foundAt = -Infinity;
  for (const run of runs) {
    const value = at(run);
    if (value === null) continue;
    const time = parseAbsolute(value);
    if (time > foundAt) {
      found = run;
      foundAt = time;
    }
  }
  return found;
}

/** The run that started last: the one whose error and steps are shown. */
export function latestRun(document: DocumentDetail): AgentRun | undefined {
  return latest(document.runs, (run) => run.startedAt);
}

/** The state of the triage, from the status and the latest run. */
export function triageState(document: DocumentDetail): TriageState {
  switch (document.status) {
    case "RECEIVED":
    case "PROCESSING":
      return { kind: "processing" };
    case "UNREADABLE":
      return { kind: "unreadable" };
    case "FAILED": {
      const error = latestRun(document)?.error ?? "";
      if (error === SPENDING_LIMIT_ERROR) return { kind: "spending-limit" };
      if (error.startsWith(INVALID_ANSWER_PREFIX))
        return { kind: "invalid-answer" };
      return { kind: "failed" };
    }
    case "DONE":
      return { kind: "result" };
  }
}

/** Text found in the document that was not followed (RN-19). */
export function notesOf(document: DocumentDetail): string[] {
  const run = latest(
    document.runs.filter((candidate) => candidate.result !== null),
    (candidate) => candidate.finishedAt,
  );
  const notes = run?.result?.notes;
  return Array.isArray(notes) &&
    notes.every((note): note is string => typeof note === "string")
    ? notes
    : [];
}

/** Whether the detail must ask again on its own (design D3). */
export function isProcessing(status: DocumentStatus): boolean {
  return status === "RECEIVED" || status === "PROCESSING";
}
