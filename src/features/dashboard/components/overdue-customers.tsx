import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { DataTable } from "@/shared/components/workspace-records";
import {
  Alert,
  LoadingIndicator,
  Select,
} from "@/shared/components/workspace-controls";
import type { SelectOption } from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { reais } from "@/shared/lib/brl";
import { customerRecordPath } from "@/shared/lib/customer-record-path";

import { daysLate } from "../lib/dashboard-view";
import { overdueCustomersQueryOptions } from "../queries/dashboard-queries";
import type { OverdueCustomer } from "../types/dashboard";
import { RetryAlert } from "./retry-alert";

/** "Clientes em atraso" with the seller filter (US-014, design D5). */
export function OverdueCustomers({
  sessionKey,
  sellerCode,
  onSeller,
}: {
  sessionKey: string;
  sellerCode: string | undefined;
  onSeller: (sellerCode: string | undefined) => void;
}) {
  const client = useApiClient();
  const list = useQuery(
    overdueCustomersQueryOptions(client, sessionKey, sellerCode),
  );
  const all = useQuery(
    overdueCustomersQueryOptions(client, sessionKey, undefined),
  );

  return (
    <section aria-labelledby="dashboard-overdue" className="grid min-w-0 gap-4">
      <h2 id="dashboard-overdue" className="font-heading text-lg font-bold">
        Clientes em atraso
      </h2>
      <div className="w-full min-w-0 sm:w-72">
        <Select
          label="Vendedor"
          value={sellerCode ?? ""}
          options={sellerOptions(all.data ?? [], sellerCode)}
          onChange={(value) => onSeller(value || undefined)}
        />
      </div>
      {list.isPending ? (
        <LoadingIndicator label="Carregando os clientes em atraso…" />
      ) : list.isError ? (
        <RetryAlert
          message="Não foi possível carregar os clientes em atraso."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.length === 0 ? (
        <Alert tone="neutral">Nenhum cliente em atraso.</Alert>
      ) : (
        <DataTable
          caption="Clientes em atraso"
          rows={list.data}
          rowKey={(customer) => customer.code}
          tableFrom="xl"
          columns={[
            {
              key: "name",
              header: "Cliente",
              cell: (customer: OverdueCustomer) => (
                <Link
                  to={customerRecordPath(customer.code)}
                  className="text-text-accent hover:text-primary underline underline-offset-3"
                >
                  {customer.legalName}
                </Link>
              ),
            },
            {
              key: "code",
              header: "Código",
              cell: (customer) => customer.code,
            },
            {
              key: "seller",
              header: "Vendedor",
              cell: (customer) => customer.sellerName,
            },
            {
              key: "amount",
              header: "Valor vencido",
              numeric: true,
              cell: (customer) => reais(customer.overdueCents),
            },
            {
              key: "count",
              header: "Títulos",
              numeric: true,
              cell: (customer) => String(customer.overdueCount),
            },
            {
              key: "days",
              header: "Maior atraso",
              numeric: true,
              cell: (customer) => daysLate(customer.maxDaysLate),
            },
          ]}
        />
      )}
    </section>
  );
}

/** "Todos", then the sellers with overdue customers, plus the chosen one. */
function sellerOptions(
  customers: OverdueCustomer[],
  chosen: string | undefined,
): SelectOption[] {
  const sellers = new Map<string, string>();
  for (const customer of customers)
    sellers.set(customer.sellerCode, customer.sellerName);
  if (chosen && !sellers.has(chosen)) sellers.set(chosen, chosen);
  return [
    { value: "", label: "Todos" },
    ...[...sellers]
      .sort(([, a], [, b]) => a.localeCompare(b, "pt-BR"))
      .map(([value, label]) => ({ value, label })),
  ];
}
