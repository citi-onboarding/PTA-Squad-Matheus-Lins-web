import { Alert } from "@/shared/components/workspace-controls";
import { reais } from "@/shared/lib/brl";

import { monthTitle } from "../lib/month-view";
import type { MonthRevenue as MonthRevenueData } from "../types/dashboard";
import { RevenueTable } from "./revenue-table";

/** The chosen month by seller and by category, in the API order (design D6). */
export function MonthRevenue({ detail }: { detail: MonthRevenueData }) {
  const headingId = `dashboard-month-${detail.month}`;
  return (
    <section aria-labelledby={headingId} className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={headingId} className="font-heading font-semibold">
          {monthTitle(detail.month)}
        </h3>
        <dl className="flex items-baseline gap-2">
          <dt className="text-text-secondary text-sm">Total do mês</dt>
          <dd className="font-semibold tabular-nums">
            {reais(detail.totalCents)}
          </dd>
        </dl>
      </div>
      {detail.totalCents === 0 ? (
        <Alert tone="neutral">Nenhum faturamento neste mês.</Alert>
      ) : (
        <div className="grid min-w-0 gap-4 lg:grid-cols-2">
          <RevenueTable
            caption="Faturamento do mês por vendedor"
            header="Vendedor"
            rows={detail.bySeller.map((row) => ({
              key: row.sellerCode,
              name: row.sellerName,
              totalCents: row.totalCents,
            }))}
          />
          <RevenueTable
            caption="Faturamento do mês por categoria"
            header="Categoria"
            rows={detail.byCategory.map((row) => ({
              key: row.category,
              name: row.category,
              totalCents: row.totalCents,
            }))}
          />
        </div>
      )}
    </section>
  );
}
