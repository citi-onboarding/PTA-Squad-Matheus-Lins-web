import { Clock3, ReceiptText } from "lucide-react";

import { StatusBadge } from "@/shared/components/workspace-controls";
import { Card } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";

import type { CustomerRecord } from "./customer-record";

const cell = "min-w-0 wrap-anywhere";
const mobileLabel = "text-text-secondary mb-1 block text-xs lg:hidden";
const headingCell = "text-text-secondary pb-3 text-left text-sm font-medium";
const recordRow =
  "border-divider grid grid-cols-2 gap-x-3 gap-y-4 border-t py-4 text-sm lg:table-row lg:[&>td]:py-3.5";

export function CustomerRecords({ customer }: { customer: CustomerRecord }) {
  return (
    <>
      <Card>
        <h2
          id="overdue-titles"
          className="font-heading mb-3 flex items-center gap-2.5 text-lg font-semibold"
        >
          <Clock3
            className="text-text-accent size-5 shrink-0"
            aria-hidden="true"
          />
          Títulos vencidos
        </h2>
        {customer.overdue.length === 0 ? (
          <p className="text-text-secondary text-sm">Nenhum título vencido.</p>
        ) : (
          <table
            aria-labelledby="overdue-titles"
            role="table"
            className="block w-full lg:table"
          >
            <thead
              role="rowgroup"
              className="sr-only lg:not-sr-only lg:table-header-group"
            >
              <tr role="row">
                <th role="columnheader" scope="col" className={headingCell}>
                  Vencimento
                </th>
                <th role="columnheader" scope="col" className={headingCell}>
                  Dias de atraso
                </th>
                <th
                  role="columnheader"
                  scope="col"
                  className={`${headingCell} lg:text-right`}
                >
                  Valor
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="block lg:table-row-group">
              {customer.overdue.map(({ dueDate, daysLate, cents }, index) => (
                <tr
                  key={`${dueDate}-${index}`}
                  role="row"
                  className={recordRow}
                >
                  <td role="cell" className={cell}>
                    <span aria-hidden="true" className={mobileLabel}>
                      Vencimento
                    </span>
                    {dueDate}
                  </td>
                  <td role="cell" className={cell}>
                    <span aria-hidden="true" className={mobileLabel}>
                      Dias de atraso
                    </span>
                    {daysLate}
                  </td>
                  <td
                    role="cell"
                    className={`${cell} font-semibold tabular-nums lg:text-right`}
                  >
                    <span aria-hidden="true" className={mobileLabel}>
                      Valor
                    </span>
                    {reais(cents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Card>
        <h2
          id="customer-orders"
          className="font-heading mb-4 flex items-center gap-2.5 text-lg font-semibold"
        >
          <ReceiptText
            className="text-text-accent size-5 shrink-0"
            aria-hidden="true"
          />
          Pedidos deste cliente no portal
        </h2>
        <table
          aria-labelledby="customer-orders"
          role="table"
          className="block w-full lg:table"
        >
          <thead
            role="rowgroup"
            className="sr-only lg:not-sr-only lg:table-header-group"
          >
            <tr role="row">
              <th role="columnheader" scope="col" className={headingCell}>
                Número
              </th>
              <th role="columnheader" scope="col" className={headingCell}>
                Data
              </th>
              <th role="columnheader" scope="col" className={headingCell}>
                Status
              </th>
              <th
                role="columnheader"
                scope="col"
                className={`${headingCell} lg:text-right`}
              >
                Valor
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="block lg:table-row-group">
            {customer.orders.map(({ number, date, status, cents }) => (
              <tr key={number} role="row" className={recordRow}>
                <td
                  role="cell"
                  className={`${cell} font-semibold tabular-nums`}
                >
                  <span aria-hidden="true" className={mobileLabel}>
                    Número
                  </span>
                  <span>{number}</span>
                </td>
                <td role="cell" className={`${cell} tabular-nums`}>
                  <span aria-hidden="true" className={mobileLabel}>
                    Data
                  </span>
                  {date}
                </td>
                <td role="cell" className={cell}>
                  <span aria-hidden="true" className={mobileLabel}>
                    Status
                  </span>
                  <StatusBadge
                    label={status}
                    tone={status === "Recusado" ? "error" : "neutral"}
                  />
                </td>
                <td
                  role="cell"
                  className={`${cell} font-semibold tabular-nums lg:text-right`}
                >
                  <span aria-hidden="true" className={mobileLabel}>
                    Valor
                  </span>
                  {reais(cents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
