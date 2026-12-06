import { Link } from "react-router-dom";

import { StatusBadge } from "@/shared/components/workspace-controls";
import { reais } from "@/shared/lib/brl";
import { useMediaQuery } from "@/shared/lib/use-media-query";

import { formatCnpj, statusLabel, statusTone } from "../lib/customer-view";
import type { CustomerSummary } from "../types/customer";
import { FieldList } from "./field-list";
import type { Field } from "./field-list";

type ResultsProps = {
  customers: CustomerSummary[];
  /** Manager and finance see every portfolio, so they see the seller. */
  showSeller: boolean;
};

const LABEL = "Resultados da busca";

// The seven columns fit beside the 248 px sidebar from 1280 px (measured with
// the real portfolio); DESIGN.md lets the 768 px start point follow content.
const WIDE_SCREEN = "(min-width: 1280px)";

// Card fields flow into as many columns as fit: one at 320 px, four or five on
// wide cards. 9.5 rem holds a formatted CNPJ, which never wraps.
const CARD_FIELD_GRID =
  "grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-y-2";

const recordPath = (customer: CustomerSummary) =>
  `/clientes/${encodeURIComponent(customer.code)}`;

/** A negative available limit is an alert, with text, not color alone. */
function AvailableLimit({ cents }: { cents: number }) {
  if (cents >= 0) return reais(cents);
  return (
    <>
      <span className="text-error">{reais(cents)}</span>
      <span className="text-error block text-xs font-semibold">
        Acima do limite
      </span>
    </>
  );
}

/**
 * DESIGN.md "Responsive table/list": a semantic table on wide screens and
 * labelled cards with the same fields below them.
 */
export function CustomerResults(props: ResultsProps) {
  const wide = useMediaQuery(WIDE_SCREEN);
  return wide ? <ResultsTable {...props} /> : <ResultCards {...props} />;
}

function ResultsTable({ customers, showSeller }: ResultsProps) {
  const headers = [
    "Razão social",
    "Código",
    "CNPJ",
    "Cidade/UF",
    "Status",
    "Limite disponível",
    ...(showSeller ? ["Vendedor"] : []),
  ];

  return (
    <div className="rounded-table border-divider bg-surface min-w-0 overflow-x-auto border">
      <table aria-label={LABEL} className="w-full text-left text-sm">
        <thead className="border-divider border-b">
          <tr>
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                className={`text-text-secondary px-4 py-3 font-semibold whitespace-nowrap ${header === "Limite disponível" ? "text-right" : ""}`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-divider divide-y">
          {customers.map((customer) => (
            // The name link covers the whole row (::after), so a click on any
            // cell opens the record while the row keeps one link (design D1).
            <tr
              key={customer.code}
              className="hover:bg-surface-interactive relative"
            >
              <td className="px-4 py-3">
                <Link
                  to={recordPath(customer)}
                  className="text-text-accent font-semibold wrap-anywhere underline-offset-2 after:absolute after:inset-0 hover:underline"
                >
                  {customer.legalName}
                </Link>
              </td>
              <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                {customer.code}
              </td>
              <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                {formatCnpj(customer.cnpj)}
              </td>
              <td className="px-4 py-3">{`${customer.city}/${customer.state}`}</td>
              <td className="px-4 py-3">
                <StatusBadge
                  label={statusLabel(customer.status)}
                  tone={statusTone(customer.status)}
                />
              </td>
              <td className="px-4 py-3 text-right font-semibold whitespace-nowrap tabular-nums">
                <AvailableLimit cents={customer.availableLimitCents} />
              </td>
              {showSeller && (
                <td className="px-4 py-3">{customer.sellerCode}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ResultCards({ customers, showSeller }: ResultsProps) {
  return (
    <ul aria-label={LABEL} className="grid min-w-0 gap-3">
      {customers.map((customer) => {
        const fields: Field[] = [
          ["Código", customer.code],
          [
            "CNPJ",
            <span key="cnpj" className="whitespace-nowrap">
              {formatCnpj(customer.cnpj)}
            </span>,
          ],
          ["Cidade/UF", `${customer.city}/${customer.state}`],
          [
            "Limite disponível",
            <AvailableLimit key="limit" cents={customer.availableLimitCents} />,
          ],
          ...(showSeller ? [["Vendedor", customer.sellerCode] as const] : []),
        ];
        return (
          <li key={customer.code} className="min-w-0">
            <Link
              to={recordPath(customer)}
              className="rounded-card-compact border-control-border bg-surface hover:bg-surface-interactive grid min-w-0 gap-3 border p-4 transition-colors"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-heading font-semibold wrap-anywhere">
                  {customer.legalName}
                </span>
                <StatusBadge
                  label={statusLabel(customer.status)}
                  tone={statusTone(customer.status)}
                />
              </div>
              <FieldList fields={fields} className={CARD_FIELD_GRID} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
