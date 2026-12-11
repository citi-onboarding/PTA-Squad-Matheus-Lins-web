import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import {
  Alert,
  Button,
  LoadingIndicator,
  StatusBadge,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import { statusLabel, typeLabel } from "../lib/triage-view";
import { documentListQueryOptions } from "../queries/document-queries";
import type { DocumentStatus } from "../types/document";
import { surface } from "./triage-styles";

const statusTones: Record<
  DocumentStatus,
  "neutral" | "info" | "success" | "error"
> = {
  RECEIVED: "neutral",
  PROCESSING: "info",
  DONE: "success",
  UNREADABLE: "error",
  FAILED: "error",
};

/** The documents the person may see, newest first (F18, RN-08). */
export function DocumentList({ sessionKey }: { sessionKey: string }) {
  const client = useApiClient();
  const list = useQuery(documentListQueryOptions(client, sessionKey));

  if (list.isPending)
    return <LoadingIndicator label="Carregando documentos…" />;
  if (list.isError)
    return (
      <div className="grid justify-items-start gap-3">
        <Alert>Não foi possível carregar os documentos.</Alert>
        <Button variant="secondary" onClick={() => void list.refetch()}>
          Tentar de novo
        </Button>
      </div>
    );
  if (list.data.length === 0)
    return <Alert tone="neutral">Nenhum documento enviado</Alert>;

  return (
    <ul aria-label="Documentos enviados" className="grid gap-3">
      {list.data.map((document) => (
        <li key={document.id} className={surface}>
          <Link
            to={`/triagem/${document.id}`}
            className="text-text font-semibold wrap-anywhere underline-offset-4 hover:underline"
          >
            {document.fileName}
          </Link>
          <div className="text-text-secondary flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span>{typeLabel(document.type)}</span>
            <span>{document.customerCode ?? "Cliente não identificado"}</span>
            <StatusBadge
              label={statusLabel(document.status)}
              tone={statusTones[document.status]}
            />
            <span>
              {formatRecifeDateTime(parseAbsolute(document.uploadedAt))}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
