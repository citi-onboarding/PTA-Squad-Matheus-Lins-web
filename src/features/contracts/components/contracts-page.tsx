import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import {
  Alert,
  Button,
  LoadingIndicator,
  Select,
} from "@/shared/components/workspace-controls";
import type { SelectOption } from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { ApiError } from "@/shared/lib/api/errors";

import { customerOptions } from "../lib/contract-view";
import { contractListQueryOptions } from "../queries/contract-queries";
import { isContractStatus } from "../types/contract";
import type { ContractFilter } from "../types/contract";
import { ContractRecords } from "./contract-records";

type ContractsPageProps = {
  /** The current session; contracts are cached per session (RN-08). */
  sessionKey: string;
  /** The filters kept in the page address. */
  filter: ContractFilter;
  onFilterChange: (filter: ContractFilter) => void;
};

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Todas" },
  { value: "ON_TIME", label: "Em dia" },
  { value: "NOTICE_DUE", label: "Avisar até…" },
  { value: "NOTICE_OVERDUE", label: "Prazo de aviso vencido" },
  { value: "EXPIRED", label: "Vencido" },
];

/** Supply contracts with their notice state, closest deadline first (F21, US-021). */
export function ContractsPage({
  sessionKey,
  filter,
  onFilterChange,
}: ContractsPageProps) {
  const client = useApiClient();
  const contracts = useQuery(
    contractListQueryOptions(client, sessionKey, filter),
  );
  // The unfiltered list, the same request as the page without filters.
  const all = useQuery(contractListQueryOptions(client, sessionKey, {}));
  const filtered =
    filter.status !== undefined || filter.customerCode !== undefined;

  if (contracts.error instanceof ApiError && contracts.error.status === 403)
    return (
      <PageFrame>
        <Alert>Você não tem acesso a esta página</Alert>
      </PageFrame>
    );

  return (
    <PageFrame>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:max-w-3xl">
        <Select
          label="Situação"
          value={filter.status ?? ""}
          options={STATUS_OPTIONS}
          onChange={(value) =>
            onFilterChange({
              ...filter,
              status: isContractStatus(value) ? value : undefined,
            })
          }
        />
        <Select
          label="Cliente"
          value={filter.customerCode ?? ""}
          options={customerOptions(all.data ?? [], filter.customerCode)}
          onChange={(value) =>
            onFilterChange({ ...filter, customerCode: value || undefined })
          }
        />
      </div>
      {contracts.isPending ? (
        <LoadingIndicator label="Carregando contratos…" />
      ) : contracts.isError ? (
        <div className="grid justify-items-start gap-3">
          <Alert>Não foi possível carregar os contratos.</Alert>
          <Button variant="secondary" onClick={() => void contracts.refetch()}>
            Tentar de novo
          </Button>
        </div>
      ) : contracts.data.length === 0 ? (
        <Alert tone="neutral">
          {filtered
            ? "Nenhum contrato com esses filtros"
            : "Nenhum contrato salvo"}
        </Alert>
      ) : (
        <ContractRecords contracts={contracts.data} />
      )}
    </PageFrame>
  );
}

function PageFrame({ children }: { children: ReactNode }) {
  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Contratos
      </h1>
      {children}
    </section>
  );
}
