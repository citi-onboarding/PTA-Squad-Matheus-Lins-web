import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { Alert, Button, Toast } from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { customerRecordPath } from "@/shared/lib/customer-record-path";

import { customerStatusLabel, MAX_ITEMS, saveLine } from "../lib/order-view";
import { useOrderEditing } from "../hooks/use-order-editing";
import type { OrderSubmission } from "../hooks/use-order-submission";
import { orderCustomerQueryOptions } from "../queries/order-queries";
import type { OrderDetail } from "../types/order";
import { CancelOrderButton } from "./cancel-order-button";
import { OrderItemLine } from "./order-item-line";
import { OrderLimitBlock } from "./order-limit-block";
import { OrderLimitBox } from "./order-limit-box";
import { OrderSubmissionFeedback } from "./order-submission-feedback";
import { OrderSubmitButton } from "./order-submit-button";
import { OrderSummaryBar } from "./order-summary-bar";
import { ProductSearch } from "./product-search";

/**
 * What the limit block offers above the limit (F08, design D8). `prepare`
 * waits for the pending changes, recalculates the limit without a send and,
 * for a draft still over it, sends the order (F07) so the API credit-blocks
 * it; it resolves true only when the order is credit-blocked and may be
 * forwarded.
 */
export type OrderForwardAction = (
  orderId: number,
  prepare: () => Promise<boolean>,
) => ReactNode;

/** Builds the order: search, items, limit box, and the limit block. */
export function OrderEditor({
  sessionKey,
  order,
  submission,
  forwardAction,
}: {
  sessionKey: string;
  order: OrderDetail;
  submission: OrderSubmission;
  forwardAction?: OrderForwardAction;
}) {
  const client = useApiClient();
  const navigate = useNavigate();
  const customer = useQuery(
    orderCustomerQueryOptions(client, sessionKey, order.customerCode),
  );
  const recordPath = customerRecordPath(order.customerCode);
  const changes = useOrderEditing(
    client,
    sessionKey,
    order,
    () => {
      void navigate(recordPath);
    },
    submission.send,
  );

  return (
    // Bottom padding below 1024 px keeps content clear of the fixed footer.
    <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-4 pb-28 lg:pb-0">
      <nav aria-label="Localização">
        <Link
          to={recordPath}
          className="text-text-accent hover:text-primary inline-flex min-h-11 items-center gap-2 text-sm font-semibold"
        >
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
          Voltar para o cliente
        </Link>
      </nav>
      <header className="border-divider flex min-w-0 flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b pb-4">
        <div className="grid min-w-0 gap-1">
          <h1 className="font-heading text-2xl leading-tight font-bold tracking-tight">
            Novo pedido
          </h1>
          <p className="wrap-anywhere">
            {customer.data
              ? `${customer.data.legalName} · ${order.customerCode}`
              : customer.isError
                ? order.customerCode
                : `Carregando cliente… · ${order.customerCode}`}
          </p>
          {customer.isError && (
            <p className="text-text-secondary text-sm">
              Não foi possível carregar o nome do cliente.
            </p>
          )}
          <p className="text-text-secondary text-sm tabular-nums">
            {saveLine(order)}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-start gap-3">
          <Button
            variant="secondary"
            busy={changes.leaving}
            onClick={changes.requestLeave}
          >
            Salvar rascunho e sair
          </Button>
          <CancelOrderButton sessionKey={sessionKey} orderId={order.id} />
          <OrderSubmitButton
            submission={submission}
            waiting={changes.sendWaiting}
            onSend={changes.requestSend}
            disabled={order.items.length === 0 || order.excessCents > 0}
          />
        </div>
      </header>
      <OrderSubmissionFeedback
        submission={submission}
        items={order.items}
        customerStatus={
          customer.data ? customerStatusLabel(customer.data.status) : undefined
        }
      />
      <OrderLimitBlock
        excessCents={order.excessCents}
        action={forwardAction?.(order.id, () =>
          changes.prepareForward(submission.sendAndRead),
        )}
      />
      {changes.limitNotice && (
        <Alert tone="neutral">{changes.limitNotice}</Alert>
      )}
      {changes.error && <Alert>{changes.error}</Alert>}
      {changes.refusal && <Alert tone="warning">{changes.refusal}</Alert>}
      <Toast onDismiss={changes.dismissNotice}>{changes.notice}</Toast>
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.44fr)]">
        <div className="grid min-w-0 gap-4">
          <ProductSearch
            sessionKey={sessionKey}
            onAdd={(code) => changes.add(code)}
          />
          <section aria-labelledby="order-items-title" className="grid gap-3">
            <h2
              id="order-items-title"
              className="font-heading text-lg font-semibold"
            >
              {`Itens do pedido (${order.items.length}/${MAX_ITEMS})`}
            </h2>
            {order.items.length === 0 ? (
              <p className="text-text-secondary">
                Nenhum item ainda. Busque um produto acima.
              </p>
            ) : (
              <ul aria-label="Itens" className="grid gap-3">
                {order.items.map((item) => (
                  <OrderItemLine
                    key={item.productCode}
                    item={item}
                    failures={changes.failures[item.productCode] ?? 0}
                    onChange={(quantity) =>
                      changes.change(item.productCode, quantity)
                    }
                    onRemove={() => changes.remove(item.productCode)}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
        <div className="min-w-0 lg:sticky lg:top-4">
          <OrderLimitBox order={order} />
        </div>
      </div>
      <OrderSummaryBar order={order} />
    </div>
  );
}
