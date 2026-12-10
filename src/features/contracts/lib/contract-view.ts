import type { SelectOption } from "@/shared/components/workspace-controls";

import type { Contract, ContractStatus } from "../types/contract";

export type ContractTone = "success" | "warning" | "error" | "neutral";

/** `YYYY-MM-DD` as `dd/mm/aaaa`, without `Date`, so no timezone moves the day. */
export function formatCalendarDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

const labels: Record<Exclude<ContractStatus, "NOTICE_DUE">, string> = {
  ON_TIME: "Em dia",
  NOTICE_OVERDUE: "Prazo de aviso vencido",
  EXPIRED: "Vencido",
};

/** The state text; `NOTICE_DUE` carries the notice deadline. */
export function contractStatusLabel({
  status,
  noticeDeadline,
}: Pick<Contract, "status" | "noticeDeadline">): string {
  return status === "NOTICE_DUE"
    ? `Avisar até ${formatCalendarDate(noticeDeadline)}`
    : labels[status];
}

// Design D5: the overdue notice still needs a decision, so it is the alert;
// an ended contract is history.
const tones: Record<ContractStatus, ContractTone> = {
  ON_TIME: "success",
  NOTICE_DUE: "warning",
  NOTICE_OVERDUE: "error",
  EXPIRED: "neutral",
};

export function contractStatusTone(status: ContractStatus): ContractTone {
  return tones[status];
}

/**
 * The customer filter: "Todos", then each customer with a contract by legal
 * name (design D3). A code chosen in the address but absent from the list
 * keeps an option, so the select shows it.
 */
export function customerOptions(
  contracts: readonly Pick<Contract, "customerCode" | "customerName">[],
  selected: string | undefined,
): SelectOption[] {
  const names = new Map(
    contracts.map(({ customerCode, customerName }) => [
      customerCode,
      customerName,
    ]),
  );
  if (selected && !names.has(selected)) names.set(selected, selected);
  const customers = [...names]
    .sort(([, a], [, b]) => a.localeCompare(b, "pt-BR"))
    .map(([code, name]) => ({
      value: code,
      label: name === code ? code : `${name} (${code})`,
    }));
  return [{ value: "", label: "Todos" }, ...customers];
}

/** "1 contrato precisa de aviso" / "N contratos precisam de aviso". */
export function noticeCountText(count: number): string {
  return count === 1
    ? "1 contrato precisa de aviso"
    : `${String(count)} contratos precisam de aviso`;
}
