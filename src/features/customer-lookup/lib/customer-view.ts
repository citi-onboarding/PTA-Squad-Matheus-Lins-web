import { ApiError } from "@/shared/lib/api/errors";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import { refreshUnavailableSchema } from "../types/customer";
import type { CustomerStatusCode } from "../types/customer";

export type StatusTone = "success" | "error" | "neutral";

const statuses: Record<
  CustomerStatusCode,
  { label: string; tone: StatusTone; restriction: string | null }
> = {
  ACTIVE: { label: "Ativo", tone: "success", restriction: null },
  BLOCKED: {
    label: "Bloqueado",
    tone: "error",
    restriction: "Cliente bloqueado: novos pedidos não são permitidos.",
  },
  INACTIVE: {
    label: "Inativo",
    tone: "neutral",
    restriction: "Cliente inativo: novos pedidos não são permitidos.",
  },
};

export function statusLabel(status: CustomerStatusCode): string {
  return statuses[status].label;
}

export function statusTone(status: CustomerStatusCode): StatusTone {
  return statuses[status].tone;
}

/** Why Novo pedido is disabled, or `null` when the customer can order (RN-02). */
export function orderRestriction(status: CustomerStatusCode): string | null {
  return statuses[status].restriction;
}

/**
 * Share of the limit used by open and overdue amounts (RN-01). Above the limit
 * it reports the real value, such as 120; only the bar is capped (DESIGN.md
 * "never hide an actual over-limit value"). A zero limit with debt has no
 * percentage, so it returns `null`.
 */
export function creditUsagePercent(credit: {
  creditLimitCents: number;
  openAmountCents: number;
  overdueAmountCents: number;
}): number | null {
  const used = credit.openAmountCents + credit.overdueAmountCents;
  if (credit.creditLimitCents <= 0) return used > 0 ? null : 0;
  return Math.max(0, Math.round((used / credit.creditLimitCents) * 100));
}

/** `46042350000111` → `46.042.350/0001-11`; other values are shown as is. */
export function formatCnpj(cnpj: string): string {
  const match = /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/.exec(cnpj);
  return match
    ? `${match[1]}.${match[2]}.${match[3]}/${match[4]}-${match[5]}`
    : cnpj;
}

const finalRecordErrors: Record<number, string> = {
  403: "Você não tem acesso a este cliente",
  404: "Cliente não encontrado",
};

/** The message that replaces the record for a 403 or 404 (RN-08). */
export function finalRecordError(error: Error | null): string | undefined {
  return error instanceof ApiError
    ? finalRecordErrors[error.status]
    : undefined;
}

/** `30/11/2026 às 14:00` in America/Recife for an API date-time. */
export function formatDataTime(iso: string): string {
  return formatRecifeDateTime(parseAbsolute(iso));
}

/**
 * The data time to show after a failed refresh (F03): the one the 503 problem
 * carries, else the time of the data on screen. A 401 never shows it: the
 * session rule leaves the page first (ADR 0005).
 */
export function refreshFailureTime(
  error: Error | null,
  dataTime: string,
): string | undefined {
  if (!error) return undefined;
  if (error instanceof ApiError && error.status === 503) {
    const problem = refreshUnavailableSchema.safeParse(error.body);
    if (problem.success) return formatDataTime(problem.data.lastUpdatedAt);
  }
  return dataTime;
}
