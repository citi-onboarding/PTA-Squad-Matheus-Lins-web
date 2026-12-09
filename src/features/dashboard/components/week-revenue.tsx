import { DataTable } from "@/shared/components/workspace-records";
import { Alert } from "@/shared/components/workspace-controls";
import { reais } from "@/shared/lib/brl";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import { weekLabel } from "../lib/dashboard-view";
import type { WeeklyRevenue } from "../types/dashboard";
import { KpiTiles } from "./kpi-tiles";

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
          <RevenueTable
            title="Por vendedor"
            caption="Faturamento por vendedor"
            header="Vendedor"
            rows={revenue.bySeller.map((row) => ({
              key: row.sellerCode,
              name: row.sellerName,
              totalCents: row.totalCents,
            }))}
          />
          <RevenueTable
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

type RevenueRow = { key: string; name: string; totalCents: number };

/** One revenue breakdown, in the API order: the largest first. */
function RevenueTable({
  title,
  caption,
  header,
  rows,
}: {
  title: string;
  caption: string;
  header: string;
  rows: RevenueRow[];
}) {
  return (
    <div className="grid min-w-0 content-start gap-2">
      <h3 className="font-heading font-semibold">{title}</h3>
      <DataTable
        caption={caption}
        rows={rows}
        rowKey={(row) => row.key}
        tableFrom="lg"
        columns={[
          { key: "name", header, cell: (row) => row.name },
          {
            key: "total",
            header: "Faturamento",
            numeric: true,
            cell: (row) => reais(row.totalCents),
          },
        ]}
      />
    </div>
  );
}
