import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";

import {
  Alert,
  Button,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { useOrderSubmission } from "../hooks/use-order-submission";
import { isEditable, openOrderError } from "../lib/order-view";
import { orderQueryOptions } from "../queries/order-queries";
import { OrderEditor } from "./order-editor";
import type { OrderForwardAction } from "./order-editor";
import { OrderSubmissionPending } from "./order-submission-pending";

/** `/pedidos/:id`: the order draft screen (US-005, US-006). */
export function OrderPage({
  sessionKey,
  id,
  forwardAction,
}: {
  /** The current session; orders are cached per session (RN-08). */
  sessionKey: string;
  id: number;
  /** The forward to finance in the limit block, filled by `src/app` (F08). */
  forwardAction?: OrderForwardAction;
}) {
  const client = useApiClient();
  const navigate = useNavigate();
  const order = useQuery(orderQueryOptions(client, sessionKey, id));
  // Kept here, not in the editor, so the outcome survives the order moving
  // between the builder and the uncertain view.
  // A sent order opens its detail (F09), as US-007 asks once it exists.
  const submission = useOrderSubmission(client, sessionKey, id, (number) => {
    void navigate(`/pedidos/${String(id)}/detalhes`, {
      state: { notice: `Pedido enviado ao ERP: nº ${number}` },
    });
  });

  if (order.isPending) return <LoadingIndicator />;
  if (order.isError) {
    const final = openOrderError(order.error);
    return final ? (
      <OrderUnavailable message={final} />
    ) : (
      <OrderUnavailable
        message="Não foi possível carregar o pedido."
        onRetry={() => void order.refetch()}
      />
    );
  }
  // Seeing is not editing (F09): an order the API lets this user read but not
  // change opens read-only, whatever its status.
  if (!order.data.canEdit)
    return (
      <OrderReadOnly
        id={order.data.id}
        message="Você pode ver este pedido, mas só quem o criou ou a gerência pode alterá-lo."
      />
    );
  const { status } = order.data;
  if (status === "SUBMITTING" || status === "SUBMIT_ERROR")
    return (
      <OrderSubmissionPending
        orderId={order.data.id}
        status={status}
        submission={submission}
      />
    );
  if (!isEditable(status))
    return (
      <OrderReadOnly
        id={order.data.id}
        message="Este pedido não está mais em rascunho e não pode ser alterado."
      />
    );

  return (
    <OrderEditor
      sessionKey={sessionKey}
      order={order.data}
      submission={submission}
      forwardAction={forwardAction}
    />
  );
}

/** An order this screen cannot change, with the way to its detail (F09). */
function OrderReadOnly({ id, message }: { id: number; message: string }) {
  return (
    <section className="mx-auto grid w-full max-w-xl min-w-0 justify-items-start gap-3">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Pedido #{id}
      </h1>
      <Alert tone="neutral">{message}</Alert>
      <Link
        to={`/pedidos/${String(id)}/detalhes`}
        className="text-text-accent hover:text-primary inline-flex min-h-11 items-center text-sm font-semibold"
      >
        Ver detalhes do pedido
      </Link>
    </section>
  );
}

/** An address that cannot be an order, shown without asking the API. */
export function OrderNotFoundPage() {
  return <OrderUnavailable message="Pedido não encontrado" />;
}

function OrderUnavailable({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <section className="mx-auto grid w-full max-w-xl min-w-0 justify-items-start gap-3">
      <h1 className="font-heading text-2xl font-bold tracking-tight">Pedido</h1>
      <Alert>{message}</Alert>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
    </section>
  );
}
