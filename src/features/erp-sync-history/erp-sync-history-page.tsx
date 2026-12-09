import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  Alert,
  Button,
  LoadingIndicator,
  StatusBadge,
} from "@/shared/components/workspace-controls";
import { Card, DataTable } from "@/shared/components/workspace-records";
import type { DataColumn } from "@/shared/components/workspace-records";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { ApiError } from "@/shared/lib/api/errors";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import { getSyncHistory } from "./erp-sync-history-api";
import type { SyncRun } from "./erp-sync-history-api";

const title = "Sincronização com o ERP";
const numberFormatter = new Intl.NumberFormat("pt-BR");
const resultLabels = {
  RUNNING: { label: "Em andamento", tone: "warning" },
  SUCCESS: { label: "Sucesso", tone: "success" },
  FAILURE: { label: "Falha", tone: "error" },
} as const;
const entities: Record<string, string> = {
  customers: "Clientes",
  products: "Produtos",
  receivables: "Títulos",
};
const knownErrors: Record<string, string> = {
  "rate limited": "Limite de requisições do ERP atingido.",
  "stale run": "Execução interrompida.",
  "skipped: customers sync failed":
    "Etapa interrompida após falha na sincronização de clientes.",
  "erp error: network": "Falha de comunicação com o ERP.",
  "erp error: timeout": "O ERP não respondeu a tempo.",
  "erp error: malformed": "O ERP retornou dados em formato inválido.",
};

function errorSummary({ error, itemsRead, itemsRejected }: SyncRun) {
  if (error === null) return "—";
  if (Object.hasOwn(knownErrors, error)) return knownErrors[error];
  const httpStatus = /^erp error: http ([45][0-9]{2})$/.exec(error);
  if (httpStatus) return `O ERP retornou o erro HTTP ${httpStatus[1]}.`;
  if (error === `too many rejected records: ${itemsRejected}/${itemsRead}`)
    return "O limite de itens rejeitados foi excedido.";
  return "Erro de sincronização.";
}

function timestamp(value: string | null) {
  return value === null ? (
    "—"
  ) : (
    <time dateTime={value}>{formatRecifeDateTime(parseAbsolute(value))}</time>
  );
}

const columns: DataColumn<SyncRun>[] = [
  { key: "type", header: "Tipo", cell: () => "Sincronização ERP" },
  {
    key: "entity",
    header: "Entidade",
    cell: ({ entity }) => (
      <span className="wrap-anywhere">
        {Object.hasOwn(entities, entity) ? entities[entity] : entity}
      </span>
    ),
  },
  {
    key: "startedAt",
    header: "Início",
    cell: ({ startedAt }) => timestamp(startedAt),
  },
  {
    key: "finishedAt",
    header: "Término",
    cell: ({ finishedAt }) => timestamp(finishedAt),
  },
  {
    key: "result",
    header: "Resultado",
    cell: ({ result }) => <StatusBadge {...resultLabels[result]} />,
  },
  {
    key: "itemsRead",
    header: "Itens lidos",
    numeric: true,
    cell: ({ itemsRead }) => numberFormatter.format(itemsRead),
  },
  {
    key: "itemsRejected",
    header: "Itens rejeitados",
    numeric: true,
    cell: ({ itemsRejected }) => numberFormatter.format(itemsRejected),
  },
  { key: "error", header: "Erro", cell: (run) => errorSummary(run) },
];

export function ErpSyncHistoryPage({ sessionKey }: { sessionKey: string }) {
  const [page, setPage] = useState(1);
  const client = useApiClient();
  const history = useQuery({
    queryKey: ["erp-sync-history", sessionKey, page],
    queryFn: ({ signal }) => getSyncHistory(client, page, signal),
    retry: false,
  });

  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        {title}
      </h1>
      <Card>
        {history.isPending ? (
          <LoadingIndicator label="Carregando histórico de sincronização…" />
        ) : history.isError ? (
          <div className="grid justify-items-start gap-3">
            <Alert>
              {history.error instanceof ApiError && history.error.status === 403
                ? "Você não tem acesso a esta página"
                : "Não foi possível carregar o histórico de sincronização."}
            </Alert>
            <Button
              variant="secondary"
              busy={history.isFetching}
              onClick={() => void history.refetch()}
            >
              Tentar novamente
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            {history.data.items.length === 0 ? (
              <p className="text-text-secondary">
                Nenhuma execução de sincronização nesta página.
              </p>
            ) : (
              <DataTable
                caption={title}
                columns={columns}
                rows={history.data.items.map((item, position) => ({
                  ...item,
                  position,
                }))}
                rowKey={(row: SyncRun & { position: number }) => row.position}
                tableFrom="xl"
              />
            )}
            <nav
              aria-label="Paginação do histórico"
              className="border-divider flex flex-wrap items-center justify-between gap-2 border-t pt-4"
            >
              <Button
                variant="secondary"
                disabled={history.data.page <= 1}
                onClick={() => setPage(history.data.page - 1)}
              >
                Anterior
              </Button>
              <p role="status" className="text-text-secondary text-sm">
                Página {numberFormatter.format(history.data.page)} de{" "}
                {numberFormatter.format(
                  Math.max(
                    1,
                    Math.ceil(history.data.totalItems / history.data.pageSize),
                  ),
                )}
              </p>
              <Button
                variant="secondary"
                disabled={
                  history.data.page >=
                  Math.ceil(history.data.totalItems / history.data.pageSize)
                }
                onClick={() => setPage(history.data.page + 1)}
              >
                Próxima
              </Button>
            </nav>
          </div>
        )}
      </Card>
    </section>
  );
}
