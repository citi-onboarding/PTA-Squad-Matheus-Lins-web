import { StatusBadge } from "@/shared/components/workspace-controls";
import { recordStyles } from "@/shared/components/record-styles";
import { useMediaQuery } from "@/shared/lib/use-media-query";

import {
  contractStatusLabel,
  contractStatusTone,
  formatCalendarDate,
} from "../lib/contract-view";
import type { Contract } from "../types/contract";

const LABEL = "Contratos";

// DESIGN.md "Responsive": five columns do not fit beside the portal menu at
// 768 px, so the table starts at 1024 px.
const WIDE_SCREEN = "(min-width: 1024px)";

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
    <div className={`${recordStyles.frame} min-w-0`}>
      <table aria-label={LABEL} className="w-full text-left text-sm">
        <thead>
          <tr>
            {HEADERS.map((header) => (
              <th
                key={header}
                scope="col"
                className={`${recordStyles.headerCell} whitespace-nowrap`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {contracts.map((contract) => (
            <tr key={contract.id} className={recordStyles.row}>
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
          <li key={contract.id} className={recordStyles.card}>
            <div>
              <Status contract={contract} />
            </div>
            <dl className="grid grid-cols-[40%_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
              {fields.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-text-secondary">{label}</dt>
                  <dd className="min-w-0 wrap-anywhere tabular-nums">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
