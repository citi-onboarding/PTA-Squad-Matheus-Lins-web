import { useId, useState } from "react";

import { buttonClassName } from "@/shared/components/button-styles";
import { DataTable } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";

import {
  monthLabel,
  semesterOf,
  semestersOf,
  semesterTitle,
} from "../lib/month-view";
import type { MonthlyRevenue } from "../types/dashboard";

/**
 * The equivalent table, opened by "Ver como tabela", one semester per page
 * (design D5). The page starts on the chosen month's semester (the last one
 * without a chosen month) and follows a month chosen while the table is open;
 * the open state and the page are component state, not in the address.
 */
export function MonthTable({
  months,
  chosen,
  onChoose,
}: {
  months: MonthlyRevenue["months"];
  chosen: string | undefined;
  onChoose: (month: string) => void;
}) {
  const [open, setOpen] = useState(false);
  /** A page turned by hand, kept only while the chosen month is the same. */
  const [turned, setTurned] = useState<{
    chosen: string | undefined;
    semester: string;
  }>();
  const tableId = useId();
  const semesters = semestersOf(months.map((row) => row.month));
  const start = chosen === undefined ? semesters.at(-1) : semesterOf(chosen);
  const semester =
    turned !== undefined && turned.chosen === chosen ? turned.semester : start;
  const page = semester === undefined ? -1 : semesters.indexOf(semester);
  const rows = months.filter((row) => semesterOf(row.month) === semester);
  const turnTo = (index: number) => {
    const next = semesters[index];
    if (next !== undefined) setTurned({ chosen, semester: next });
  };
  return (
    <div className="grid min-w-0 gap-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={tableId}
        onClick={() => {
          setTurned(undefined);
          setOpen(!open);
        }}
        className={`${buttonClassName("secondary")} justify-self-start`}
      >
        {open ? "Ocultar tabela" : "Ver como tabela"}
      </button>
      <div id={tableId} hidden={!open} className="grid min-w-0 gap-3">
        {open && semester !== undefined && (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => turnTo(page - 1)}
              className={buttonClassName("secondary")}
            >
              Semestre anterior
            </button>
            <h3 className="font-heading text-base font-bold">
              {semesterTitle(semester)}
            </h3>
            <button
              type="button"
              disabled={page >= semesters.length - 1}
              onClick={() => turnTo(page + 1)}
              className={buttonClassName("secondary")}
            >
              Próximo semestre
            </button>
          </div>
        )}
        {open && (
          <DataTable
            caption="Faturamento mês a mês"
            rows={rows}
            rowKey={(row) => row.month}
            columns={[
              {
                key: "month",
                header: "Mês",
                cell: (row) => (
                  <button
                    type="button"
                    aria-pressed={row.month === chosen}
                    onClick={() => onChoose(row.month)}
                    className="text-text-accent hover:text-primary aria-pressed:text-primary min-h-6 font-semibold underline-offset-3 hover:underline aria-pressed:underline"
                  >
                    {monthLabel(row.month)}
                  </button>
                ),
              },
              {
                key: "total",
                header: "Faturamento",
                numeric: true,
                cell: (row) => reais(row.totalCents),
              },
            ]}
          />
        )}
      </div>
    </div>
  );
}
