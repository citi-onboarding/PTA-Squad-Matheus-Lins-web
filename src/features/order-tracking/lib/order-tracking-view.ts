import { TRACKED_ORDER_STATUSES } from "../types/order-tracking";
import type {
  OrderSource,
  OrderStatus,
  TrackedOrderStatus,
} from "../types/order-tracking";

export type StatusTone = "success" | "error" | "warning" | "neutral" | "info";

/** DESIGN.md "Domain status mapping" for orders. */
const statusViews: Partial<
  Record<OrderStatus, { label: string; tone: StatusTone }>
> = {
  DRAFT: { label: "Rascunho", tone: "neutral" },
  CREDIT_BLOCKED: { label: "Bloqueado por crédito", tone: "warning" },
  SUBMITTING: { label: "Enviando", tone: "info" },
  SENT_TO_ERP: { label: "Enviado ao ERP", tone: "success" },
  SUBMIT_ERROR: { label: "Erro de envio", tone: "error" },
  // F08 / US-008 (design D6).
  AWAITING_FINANCE: { label: "Aguardando financeiro", tone: "warning" },
  APPROVED: { label: "Aprovado", tone: "info" },
  REJECTED: { label: "Recusado", tone: "error" },
  CANCELLED: { label: "Cancelado", tone: "neutral" },
};

/**
 * The pt-BR label and DESIGN.md variant of an order status. A status the
 * contract adds later shows its raw value instead of failing.
 */
export function orderStatusView(status: OrderStatus): {
  label: string;
  tone: StatusTone;
} {
  return statusViews[status] ?? { label: status, tone: "neutral" };
}

/** "Portal" or "PDF". */
export function sourceLabel(source: OrderSource): string {
  return source === "PDF" ? "PDF" : "Portal";
}

/** The ERP number, or "—" with an accessible name when there is none. */
export function erpNumberView(erpOrderNumber: number | null): {
  text: string;
  label: string;
} {
  if (erpOrderNumber === null) return { text: "—", label: "sem número do ERP" };
  const text = String(erpOrderNumber);
  return { text, label: text };
}

/** The status filter's choices: "Todos" (empty) and every tracked status. */
export const STATUS_FILTER_OPTIONS = [
  { value: "", label: "Todos" },
  ...TRACKED_ORDER_STATUSES.map((status) => ({
    value: status,
    label: orderStatusView(status).label,
  })),
];

/** A status from the address, or undefined ("Todos") when it is not a tracked one. */
export function trackedStatusFrom(
  value: string | null,
): TrackedOrderStatus | undefined {
  return TRACKED_ORDER_STATUSES.find((status) => status === value);
}

/** The shortcut an editable order offers, if any (F09). */
export function orderShortcut(order: {
  status: OrderStatus;
  canEdit: boolean;
}): "Continuar montando" | "Tentar de novo" | null {
  if (!order.canEdit) return null;
  if (order.status === "DRAFT" || order.status === "CREDIT_BLOCKED")
    return "Continuar montando";
  if (order.status === "SUBMIT_ERROR") return "Tentar de novo";
  return null;
}
