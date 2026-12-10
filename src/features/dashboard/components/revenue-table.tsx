import { DataTable } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";

/** One line of a revenue breakdown: a seller, a state, or a category. */
export type RevenueRow = { key: string; name: string; totalCents: number };

/**
 * One revenue breakdown in reais (RN-13), in the API order: the largest
 * first. A table from 1024 px, labelled cards below (F13 design D4).
 */
export function RevenueTable({
  caption,
  header,
  rows,
}: {
  caption: string;
  header: string;
  rows: RevenueRow[];
}) {
  return (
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
  );
}
