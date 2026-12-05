import { Link } from "react-router-dom";

import { buttonClassName } from "@/shared/components/button-styles";
import {
  Alert,
  Button,
  StatusBadge,
} from "@/shared/components/workspace-controls";

import { erpNumberView, orderStatusView } from "../lib/order-tracking-view";
import type { OrderSummary } from "../types/order-tracking";

/**
 * The row link to the order detail; its name says which order. It covers its
 * row (::after), so a click anywhere on the row opens the detail (DESIGN.md).
 */
export function OrderDetailLink({ id }: { id: number }) {
  return (
    <Link
      to={`/pedidos/${String(id)}/detalhes`}
      aria-label={`Ver pedido #${String(id)}`}
      className={`${buttonClassName("secondary")} whitespace-nowrap after:absolute after:inset-0`}
    >
      Ver pedido
    </Link>
  );
}

export function OrderStatusBadge({
  status,
}: {
  status: OrderSummary["status"];
}) {
  const view = orderStatusView(status);
  return <StatusBadge label={view.label} tone={view.tone} />;
}

export function ErpNumber({ value }: { value: number | null }) {
  const view = erpNumberView(value);
  return (
    <span aria-label={view.label} className="tabular-nums">
      {view.text}
    </span>
  );
}

/** A failure the user can retry: the message and "Tentar de novo". */
export function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="grid justify-items-start gap-3">
      <Alert>{message}</Alert>
      <Button variant="secondary" onClick={onRetry}>
        Tentar de novo
      </Button>
    </div>
  );
}
