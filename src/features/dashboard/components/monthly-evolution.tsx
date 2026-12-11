import type { UseQueryResult } from "@tanstack/react-query";

import { LoadingIndicator } from "@/shared/components/workspace-controls";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import type { MonthlyRevenue, MonthRevenue } from "../types/dashboard";
import { MonthRevenue as MonthDetail } from "./month-revenue";
import { MonthTable } from "./month-table";
import { RetryAlert } from "./retry-alert";
import { RevenueBars } from "./revenue-bars";

/**
 * "Evolução" (F15, US-015): the revenue of every month as bars, the
 * equivalent table behind a disclosure, and the chosen month's detail.
 */
export function MonthlyEvolution({
  monthly,
  detail,
  chosen,
  onChoose,
}: {
  monthly: UseQueryResult<MonthlyRevenue>;
  detail: UseQueryResult<MonthRevenue>;
  chosen: string | undefined;
  onChoose: (month: string) => void;
}) {
  return (
    <section
      aria-labelledby="dashboard-evolution"
      className="grid min-w-0 gap-4"
    >
      <div className="grid gap-1">
        <h2 id="dashboard-evolution" className="font-heading text-lg font-bold">
          Evolução
        </h2>
        {monthly.isSuccess && (
          <p className="text-text-secondary text-sm">
            {monthly.data.lastSyncAt
              ? `Atualizado em ${formatRecifeDateTime(parseAbsolute(monthly.data.lastSyncAt))}`
              : "ERP ainda não sincronizado"}
          </p>
        )}
      </div>
      {monthly.isPending ? (
        <LoadingIndicator label="Carregando a evolução do faturamento…" />
      ) : monthly.isError ? (
        <RetryAlert
          message="Não foi possível carregar a evolução do faturamento."
          onRetry={() => void monthly.refetch()}
        />
      ) : (
        <>
          <RevenueBars
            months={monthly.data.months}
            chosen={chosen}
            onChoose={onChoose}
          />
          <MonthTable
            months={monthly.data.months}
            chosen={chosen}
            onChoose={onChoose}
          />
          {chosen === undefined ? null : detail.isPending ? (
            <LoadingIndicator label="Carregando o mês…" />
          ) : detail.isError ? (
            <RetryAlert
              message="Não foi possível carregar o mês."
              onRetry={() => void detail.refetch()}
            />
          ) : (
            <MonthDetail detail={detail.data} />
          )}
        </>
      )}
    </section>
  );
}
