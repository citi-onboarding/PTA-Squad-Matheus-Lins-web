import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { buttonClassName } from "@/shared/components/button-styles";
import {
  Alert,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import {
  Card,
  DataTable,
  StatusTimeline,
} from "@/shared/components/workspace-records";
import type { DataColumn } from "@/shared/components/workspace-records";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { ApiError } from "@/shared/lib/api/errors";
import { reais } from "@/shared/lib/brl";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDate, formatRecifeTime } from "@/shared/lib/format-recife";

import {
  orderShortcut,
  orderStatusView,
  sourceLabel,
} from "../lib/order-tracking-view";
import {
  orderDetailQueryOptions,
  orderHistoryQueryOptions,
} from "../queries/order-tracking-queries";
import type {
  OrderHistoryEntry,
  TrackedOrderDetail,
  TrackedOrderItem,
} from "../types/order-tracking";
import { ErpNumber, LoadError, OrderStatusBadge } from "./order-cells";

const finalErrors: Record<number, string> = {
  403: "Você não tem acesso a este pedido",
  404: "Pedido não encontrado",
};

const itemColumns: DataColumn<TrackedOrderItem>[] = [
  {
    key: "description",
    header: "Produto",
    cell: (item) => (
      <span className="grid">
        <span>{item.description}</span>
        <span className="text-text-secondary text-sm tabular-nums">
          {item.productCode}
        </span>
      </span>
    ),
  },
  {
    key: "quantity",
    header: "Quantidade",
    numeric: true,
    cell: (item) => `${String(item.quantity)} ${item.unit}`,
  },
  {
    key: "unit-price",
    header: "Preço unitário",
    numeric: true,
    cell: (item) => reais(item.unitPriceCents),
  },
  {
    key: "subtotal",
    header: "Subtotal",
    numeric: true,
    cell: (item) => reais(item.subtotalCents),
  },
];

/** "dd/MM/yyyy HH:mm" in America/Recife. */
function recifeDateTime(iso: string): string {
  const timestamp = parseAbsolute(iso);
  return `${formatRecifeDate(timestamp)} ${formatRecifeTime(timestamp)}`;
}

function historyTitle(entry: OrderHistoryEntry): string {
  const to = orderStatusView(entry.to).label;
  return entry.from === null
    ? `Criado como ${to}`
    : `${orderStatusView(entry.from).label} → ${to}`;
}

/** The order detail: summary, items, and history (US-009). */
export function OrderDetailPage({
  sessionKey,
  id,
  cancelAction,
  forwardAction,
}: {
  /** The current session; orders are cached per session (RN-08). */
  sessionKey: string;
  id: number;
  /**
   * "Cancelar pedido", composed by `src/app` from `order-draft` (task #38); shown
   * only for a DRAFT or CREDIT_BLOCKED order this user may edit.
   */
  cancelAction?: (orderId: number) => ReactNode;
  /**
   * "Encaminhar ao financeiro", composed by `src/app` from `finance-approval`
   * (F08); shown only for a CREDIT_BLOCKED order this user may edit.
   */
  forwardAction?: (orderId: number) => ReactNode;
}) {
  const client = useApiClient();
  const detail = useQuery(orderDetailQueryOptions(client, sessionKey, id));

  return (
    <OrderDetailFrame>
      {detail.isPending ? (
        <LoadingIndicator />
      ) : detail.isError ? (
        <DetailError
          error={detail.error}
          onRetry={() => void detail.refetch()}
        />
      ) : (
        <OrderDetailContent
          order={detail.data}
          sessionKey={sessionKey}
          cancelAction={cancelAction}
          forwardAction={forwardAction}
        />
      )}
    </OrderDetailFrame>
  );
}

/** An address id that cannot be an order: no request is made. */
export function OrderDetailNotFoundPage() {
  return (
    <OrderDetailFrame>
      <Alert>Pedido não encontrado</Alert>
    </OrderDetailFrame>
  );
}

function OrderDetailFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-4">
      <nav aria-label="Localização">
        <Link
          to="/pedidos"
          className="text-text-accent hover:text-primary inline-flex min-h-11 items-center gap-2 text-sm font-semibold"
        >
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
          Voltar para Meus pedidos
        </Link>
      </nav>
      {children}
    </div>
  );
}

function OrderDetailContent({
  order,
  sessionKey,
  cancelAction,
  forwardAction,
}: {
  order: TrackedOrderDetail;
  sessionKey: string;
  cancelAction?: (orderId: number) => ReactNode;
  forwardAction?: (orderId: number) => ReactNode;
}) {
  const shortcut = orderShortcut(order);
  const cancellable =
    order.canEdit &&
    (order.status === "DRAFT" || order.status === "CREDIT_BLOCKED");
  const forwardable = order.canEdit && order.status === "CREDIT_BLOCKED";
  return (
    <>
      <header className="border-divider flex min-w-0 flex-wrap items-center justify-between gap-3 border-b pb-4">
        <h1 className="font-heading text-2xl leading-tight font-bold tracking-tight">
          Pedido #{order.id}
        </h1>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {forwardable && forwardAction?.(order.id)}
          {cancellable && cancelAction?.(order.id)}
          {shortcut && (
            <Link
              to={`/pedidos/${String(order.id)}`}
              className={buttonClassName("primary")}
            >
              {shortcut}
            </Link>
          )}
        </div>
      </header>
      <section aria-label="Resumo do pedido">
        <Card>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Cliente">
              <span className="grid">
                <span className="wrap-anywhere">{order.customerName}</span>
                <span className="text-text-secondary text-sm tabular-nums">
                  {order.customerCode}
                </span>
              </span>
            </Field>
            <Field label="Status">
              <OrderStatusBadge status={order.status} />
            </Field>
            <Field label="Total">
              <span className="tabular-nums">{reais(order.totalCents)}</span>
            </Field>
            <Field label="Nº ERP">
              <ErpNumber value={order.erpOrderNumber} />
            </Field>
            <Field label="Origem">{sourceLabel(order.source)}</Field>
            <Field label="Criado por">{order.createdBy.name}</Field>
            <Field label="Criado em">
              <span className="tabular-nums">
                {recifeDateTime(order.createdAt)}
              </span>
            </Field>
            {order.forwardJustification !== null && (
              <Field label="Justificativa do encaminhamento" wide>
                <span className="wrap-anywhere">
                  {order.forwardJustification}
                </span>
              </Field>
            )}
            {order.refusalReason !== null && (
              <Field label="Motivo da recusa" wide>
                <span className="wrap-anywhere">{order.refusalReason}</span>
              </Field>
            )}
          </dl>
        </Card>
      </section>
      <Card>
        <h2 className="font-heading mb-3 text-lg font-semibold">Itens</h2>
        <DataTable
          caption="Itens do pedido"
          columns={itemColumns}
          rows={order.items}
          rowKey={(item) => item.productCode}
        />
      </Card>
      <Card>
        <h2 className="font-heading mb-1 text-lg font-semibold">Histórico</h2>
        <OrderHistory sessionKey={sessionKey} id={order.id} />
      </Card>
    </>
  );
}

function OrderHistory({ sessionKey, id }: { sessionKey: string; id: number }) {
  const client = useApiClient();
  const history = useQuery(orderHistoryQueryOptions(client, sessionKey, id));

  if (history.isPending) return <LoadingIndicator />;
  if (history.isError)
    return (
      <LoadError
        message="Não foi possível carregar o histórico."
        onRetry={() => void history.refetch()}
      />
    );
  return (
    <StatusTimeline
      label="Histórico do pedido"
      entries={history.data.map((entry, index) => ({
        key: `${entry.at}-${String(index)}`,
        title: historyTitle(entry),
        timestamp: recifeDateTime(entry.at),
        actor: entry.user?.name ?? "Sistema",
        note: entry.note,
      }))}
    />
  );
}

function Field({
  label,
  wide = false,
  children,
}: {
  label: string;
  /** A free text that spans the whole summary row. */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`grid min-w-0 gap-1 ${wide ? "sm:col-span-2 lg:col-span-4" : ""}`}
    >
      <dt className="text-text-secondary text-sm">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function DetailError({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}) {
  const final =
    error instanceof ApiError ? finalErrors[error.status] : undefined;
  if (final) return <Alert>{final}</Alert>;

  return (
    <LoadError
      message="Não foi possível carregar o pedido."
      onRetry={onRetry}
    />
  );
}
