import { StatusBadge } from "@/shared/components/workspace-controls";
import { useMediaQuery } from "@/shared/lib/use-media-query";

import {
  contractStatusLabel,
  contractStatusTone,
  formatCalendarDate,
} from "../lib/contract-view";
import type { Contract } from "../types/contract";

const LABEL = "Contratos";

// DESIGN.md "Responsive table/list": five short columns fit from 768 px.
const WIDE_SCREEN = "(min-width: 768px)";

const HEADERS = ["Cliente", "Número", "Término", "Prazo de aviso", "Situação"];

function Status({ contract }: { contract: Contract }) {
  return (
    <StatusBadge
      label={contractStatusLabel(contract)}
      tone={contractStatusTone(contract.status)}
    />
  );
}

function Customer({ contract }: { contract: Contract }) {
  return (
    <>
      <span className="block font-semibold wrap-anywhere">
        {contract.customerName}
      </span>
      <span className="text-text-secondary block text-xs tabular-nums">
        {contract.customerCode}
      </span>
    </>
  );
}

/** Contracts in the API order: a table on wide screens, labelled cards below. */
export function ContractRecords({ contracts }: { contracts: Contract[] }) {
  const wide = useMediaQuery(WIDE_SCREEN);
  return wide ? (
    <ContractTable contracts={contracts} />
  ) : (
    <ContractCards contracts={contracts} />
  );
}

function ContractTable({ contracts }: { contracts: Contract[] }) {
  return (
    <div className="rounded-card border-divider bg-surface min-w-0 overflow-x-auto border">
      <table aria-label={LABEL} className="w-full text-left text-sm">
        <thead className="border-divider border-b">
          <tr>
            {HEADERS.map((header) => (
              <th
                key={header}
                scope="col"
                className="text-text-secondary px-4 py-3 font-semibold whitespace-nowrap"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-divider divide-y">
          {contracts.map((contract) => (
            <tr key={contract.id}>
              <td className="px-4 py-3">
                <Customer contract={contract} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                {contract.number}
              </td>
              <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                {formatCalendarDate(contract.endDate)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                {formatCalendarDate(contract.noticeDeadline)}
              </td>
              <td className="px-4 py-3">
                <Status contract={contract} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ContractCards({ contracts }: { contracts: Contract[] }) {
  return (
    <ul aria-label={LABEL} className="grid min-w-0 gap-3">
      {contracts.map((contract) => {
        const fields = [
          ["Cliente", <Customer key="customer" contract={contract} />],
          ["Número", contract.number],
          ["Término", formatCalendarDate(contract.endDate)],
          ["Prazo de aviso", formatCalendarDate(contract.noticeDeadline)],
        ] as const;
        return (
          <li
            key={contract.id}
            className="rounded-card border-control-border bg-surface grid min-w-0 gap-3 border p-4"
          >
            <div>
              <Status contract={contract} />
            </div>
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-x-4 gap-y-2 text-sm">
              {fields.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-text-secondary">{label}</dt>
                  <dd className="wrap-anywhere tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
