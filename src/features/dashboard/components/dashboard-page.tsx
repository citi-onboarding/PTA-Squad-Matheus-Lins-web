import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import {
  Alert,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { ApiError } from "@/shared/lib/api/errors";

import { todayInRecife } from "../lib/dashboard-view";
import { chosenMonth } from "../lib/month-view";
import {
  monthlyRevenueQueryOptions,
  monthRevenueQueryOptions,
  overdueCustomersQueryOptions,
  weeklyRevenueQueryOptions,
} from "../queries/dashboard-queries";
import type { DashboardFilters } from "../types/dashboard";
import { MonthlyEvolution } from "./monthly-evolution";
import { OverdueCustomers } from "./overdue-customers";
import { RetryAlert } from "./retry-alert";
import { WeekNavigation } from "./week-navigation";
import { WeekHeading, WeekRevenue } from "./week-revenue";

type DashboardPageProps = {
  /** The current session; the numbers are cached per session. */
  sessionKey: string;
  /** The week and the seller kept in the page address (design D1). */
  filters: DashboardFilters;
  onFiltersChange: (filters: DashboardFilters) => void;
};

/** "Painel": the commercial dashboard of the manager and finance (F13–F15). */
export function DashboardPage({
  sessionKey,
  filters,
  onFiltersChange,
}: DashboardPageProps) {
  const client = useApiClient();
  const revenue = useQuery(
    weeklyRevenueQueryOptions(client, sessionKey, filters.week),
  );
  // The same query as the overdue block, shared through the cache: a 403
  // from either request denies the whole page (design D6).
  const overdue = useQuery(
    overdueCustomersQueryOptions(client, sessionKey, filters.sellerCode),
  );
  const monthly = useQuery(monthlyRevenueQueryOptions(client, sessionKey));
  const month = monthly.isSuccess
    ? chosenMonth(monthly.data.months, filters.month)
    : undefined;
  const detail = useQuery(monthRevenueQueryOptions(client, sessionKey, month));
  const today = todayInRecife();

  if (
    [revenue, overdue, monthly, detail].some((query) =>
      isForbidden(query.error),
    )
  )
    return (
      <PageFrame>
        <Alert>Você não tem acesso a esta página</Alert>
      </PageFrame>
    );

  return (
    <PageFrame>
      <section
        aria-labelledby={revenue.isSuccess ? "dashboard-week" : undefined}
        className="grid min-w-0 gap-4"
      >
        {revenue.isSuccess && <WeekHeading revenue={revenue.data} />}
        {/* Outside the states below, so it keeps the focus while a week loads. */}
        <WeekNavigation
          chosenDay={filters.week ?? today}
          today={today}
          onWeek={(week) => onFiltersChange({ ...filters, week })}
        />
        {revenue.isPending ? (
          <LoadingIndicator label="Carregando o faturamento…" />
        ) : revenue.isError ? (
          <RetryAlert
            message="Não foi possível carregar o faturamento."
            onRetry={() => void revenue.refetch()}
          />
        ) : (
          <WeekRevenue revenue={revenue.data} />
        )}
      </section>
      <MonthlyEvolution
        monthly={monthly}
        detail={detail}
        chosen={month}
        onChoose={(next) => onFiltersChange({ ...filters, month: next })}
      />
      <OverdueCustomers
        sessionKey={sessionKey}
        sellerCode={filters.sellerCode}
        onSeller={(sellerCode) => onFiltersChange({ ...filters, sellerCode })}
      />
    </PageFrame>
  );
}

function isForbidden(error: Error | null): boolean {
  return error instanceof ApiError && error.status === 403;
}

function PageFrame({ children }: { children: ReactNode }) {
  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
      <h1 className="font-heading text-2xl font-bold tracking-tight">Painel</h1>
      {children}
    </section>
  );
}
