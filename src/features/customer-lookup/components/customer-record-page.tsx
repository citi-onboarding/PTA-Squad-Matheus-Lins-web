import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  Alert,
  Button,
  LoadingIndicator,
  StatusBadge,
} from "@/shared/components/workspace-controls";
import { Card } from "@/shared/components/workspace-records";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { ApiError } from "@/shared/lib/api/errors";

import { formatCnpj, statusLabel, statusTone } from "../lib/customer-view";
import { customerDetailQueryOptions } from "../queries/customer-queries";
import { CustomerCreditBox } from "./customer-credit-box";
import { FieldList } from "./field-list";
import { OverdueReceivables } from "./overdue-receivables";

const finalErrors: Record<number, string> = {
  403: "Você não tem acesso a este cliente",
  404: "Cliente não encontrado",
};

/** Customer record in the proposal layout (US-004, RN-01, RN-02, RN-13). */
export function CustomerRecordPage({
  sessionKey,
  code,
  canOrder,
  orders,
}: {
  /** The current session; records are cached per session (RN-08). */
  sessionKey: string;
  code: string;
  /** Whether the user's role creates orders (seller and manager, PRD 4.2). */
  canOrder: boolean;
  /** The customer's portal orders, composed by the app for allowed roles. */
  orders?: ReactNode;
}) {
  const client = useApiClient();
  const record = useQuery(customerDetailQueryOptions(client, sessionKey, code));

  return (
    <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-4">
      <nav aria-label="Localização">
        <Link
          to="/clientes"
          className="text-text-accent hover:text-primary inline-flex min-h-11 items-center gap-2 text-sm font-semibold"
        >
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
          Voltar para a busca
        </Link>
      </nav>
      {record.isPending ? (
        <LoadingIndicator />
      ) : record.isError ? (
        <RecordError
          error={record.error}
          onRetry={() => void record.refetch()}
        />
      ) : (
        <>
          <header className="border-divider flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-b pb-4">
            <h1 className="font-heading text-2xl leading-tight font-bold tracking-tight wrap-anywhere">
              {record.data.legalName}
            </h1>
            <StatusBadge
              label={statusLabel(record.data.status)}
              tone={statusTone(record.data.status)}
            />
            <p className="text-text-secondary flex w-full flex-wrap gap-x-3 text-sm tabular-nums">
              <span>{record.data.code}</span>
              <span className="wrap-anywhere">
                CNPJ {formatCnpj(record.data.cnpj)}
              </span>
            </p>
          </header>
          <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.44fr)]">
            <div className="min-w-0 xl:col-start-2 xl:row-start-1">
              <CustomerCreditBox customer={record.data} canOrder={canOrder} />
            </div>
            <div className="grid min-w-0 gap-4 xl:col-start-1 xl:row-start-1">
              <Card>
                <FieldList
                  fields={[
                    ["Segmento", record.data.segment],
                    ["Cidade/UF", `${record.data.city}/${record.data.state}`],
                    ["Vendedor", record.data.sellerCode],
                  ]}
                  className="grid-cols-2 gap-y-4 md:grid-cols-3"
                />
              </Card>
              <OverdueReceivables
                receivables={record.data.overdueReceivables}
              />
              {orders}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function RecordError({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}) {
  const final =
    error instanceof ApiError ? finalErrors[error.status] : undefined;
  if (final) return <Alert>{final}</Alert>;

  return (
    <div className="grid justify-items-start gap-3">
      <Alert>Não foi possível carregar o cliente.</Alert>
      <Button variant="secondary" onClick={onRetry}>
        Tentar de novo
      </Button>
    </div>
  );
}
