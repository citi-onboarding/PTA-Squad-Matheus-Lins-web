import { useId } from "react";

import { Card } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDate } from "@/shared/lib/format-recife";

import type { OverdueReceivable } from "../types/customer";
import { FieldList } from "./field-list";

function daysLabel(days: number): string {
  return `${days} ${days === 1 ? "dia" : "dias"}`;
}

/** Overdue receivables of the customer, or a note when there are none. */
export function OverdueReceivables({
  receivables,
}: {
  receivables: OverdueReceivable[];
}) {
  const titleId = useId();

  return (
    <Card>
      <section aria-labelledby={titleId}>
        <h2 id={titleId} className="font-heading text-lg font-semibold">
          Títulos vencidos
        </h2>
        {receivables.length === 0 ? (
          <p className="text-text-secondary mt-3">Nenhum título vencido</p>
        ) : (
          <ul className="divide-divider mt-3 grid divide-y">
            {receivables.map((receivable) => (
              <li
                key={`${receivable.number}-${receivable.installment}`}
                className="py-3"
              >
                <FieldList
                  fields={[
                    ["Título", String(receivable.number)],
                    ["Parcela", receivable.installment],
                    [
                      "Vencimento",
                      formatRecifeDate(parseAbsolute(receivable.dueAt)),
                    ],
                    ["Atraso", daysLabel(receivable.daysOverdue)],
                    ["Valor", reais(receivable.amountCents)],
                  ]}
                  className="grid-cols-2 gap-y-2 sm:grid-cols-5"
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Card>
  );
}
