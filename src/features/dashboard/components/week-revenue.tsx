import { Alert } from "@/shared/components/workspace-controls";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import { weekLabel } from "../lib/dashboard-view";
import type { WeeklyRevenue } from "../types/dashboard";
import { KpiTiles } from "./kpi-tiles";
import { RevenueTable } from "./revenue-table";

/** The chosen week's dates and the last synchronization (US-013, US-002). */
export function WeekHeading({ revenue }: { revenue: WeeklyRevenue }) {
  return (
    <div className="grid gap-1">
      <h2 id="dashboard-week" className="font-heading text-lg font-bold">
        {weekLabel(revenue.weekStart, revenue.weekEnd)}
      </h2>
      <p className="text-text-secondary text-sm">
        {revenue.lastSyncAt
          ? `Atualizado em ${formatRecifeDateTime(parseAbsolute(revenue.lastSyncAt))}`
          : "ERP ainda não sincronizado"}
      </p>
    </div>
  );
}

/** The chosen week's KPIs and its tables by seller and by state (US-013). */
export function WeekRevenue({ revenue }: { revenue: WeeklyRevenue }) {
  return (
    <>
      <KpiTiles revenue={revenue} />
      {revenue.bySeller.length === 0 && revenue.byState.length === 0 ? (
        <Alert tone="neutral">Nenhum faturamento nesta semana.</Alert>
      ) : (
        <div className="grid min-w-0 gap-4 lg:grid-cols-2">
          <TitledRevenueTable
            title="Por vendedor"
            caption="Faturamento por vendedor"
            header="Vendedor"
            rows={revenue.bySeller.map((row) => ({
              key: row.sellerCode,
              name: row.sellerName,
              totalCents: row.totalCents,
            }))}
          />
          <TitledRevenueTable
            title="Por estado"
            caption="Faturamento por estado"
            header="Estado"
            rows={revenue.byState.map((row) => ({
              key: row.state,
              name: row.state,
              totalCents: row.totalCents,
            }))}
          />
        </div>
      )}
    </>
  );
}

/** A breakdown of the week under its own title. */
function TitledRevenueTable({
  title,
  ...table
}: { title: string } & Parameters<typeof RevenueTable>[0]) {
  return (
    <div className="grid min-w-0 content-start gap-2">
      <h3 className="font-heading font-semibold">{title}</h3>
      <RevenueTable {...table} />
    </div>
  );
}
