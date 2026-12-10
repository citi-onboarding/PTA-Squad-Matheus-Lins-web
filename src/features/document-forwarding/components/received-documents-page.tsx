import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import type { ReactNode } from "react";

import {
  Alert,
  Button,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { receivedText } from "../lib/document-forward-view";
import { inboxQueryOptions } from "../queries/document-forward-queries";

/** Documentos recebidos: what was forwarded to finance or the manager (US-024). */
export function ReceivedDocumentsPage({
  sessionKey,
  pdfAction,
}: {
  /** The current session; the inbox is cached per session (RN-08). */
  sessionKey: string;
  /**
   * "Abrir PDF" for one item, composed by `src/app` with the triage viewer
   * (task #44); this feature does not import `document-triage`.
   */
  pdfAction?: (item: { id: number; fileName: string }) => ReactNode;
}) {
  const client = useApiClient();
  const inbox = useQuery(inboxQueryOptions(client, sessionKey));
  const titleId = useId();

  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <h1
        id={titleId}
        className="font-heading text-2xl font-bold tracking-tight"
      >
        Documentos recebidos
      </h1>
      {inbox.isPending ? (
        <LoadingIndicator />
      ) : inbox.isError ? (
        <div className="grid justify-items-start gap-3">
          <Alert>Não foi possível carregar os documentos recebidos.</Alert>
          <Button variant="secondary" onClick={() => void inbox.refetch()}>
            Tentar de novo
          </Button>
        </div>
      ) : inbox.data.length === 0 ? (
        <Alert tone="neutral">Nenhum documento recebido</Alert>
      ) : (
        <ul aria-labelledby={titleId} className="grid min-w-0 gap-3">
          {inbox.data.map((item) => (
            <li
              key={item.id}
              className="border-hairline bg-canvas-secondary/60 grid min-w-0 gap-2 rounded-2xl border p-4"
            >
              <p className="font-semibold wrap-anywhere">{item.fileName}</p>
              <p className="wrap-anywhere">{item.summary}</p>
              <p className="text-text-secondary text-sm">
                {receivedText(item.forwardedByName, item.forwardedAt)}
              </p>
              {item.note && (
                <p className="text-sm wrap-anywhere">Nota: {item.note}</p>
              )}
              {pdfAction?.(item)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
