import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Button,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { useOrderSubmission } from "../hooks/use-order-submission";
import {
  customerRecordPath,
  isEditable,
  openOrderError,
} from "../lib/order-view";
import { orderQueryOptions } from "../queries/order-queries";
import { OrderEditor } from "./order-editor";
import { OrderSubmissionPending } from "./order-submission-pending";

/** `/pedidos/:id`: the order draft screen (US-005, US-006). */
export function OrderPage({
  sessionKey,
  id,
}: {
  /** The current session; orders are cached per session (RN-08). */
  sessionKey: string;
  id: number;
}) {
  const client = useApiClient();
  const navigate = useNavigate();
  const order = useQuery(orderQueryOptions(client, sessionKey, id));
  // Kept here, not in the editor, so the outcome survives the order moving
  // between the builder and the uncertain view.
  const submission = useOrderSubmission(client, sessionKey, id, (number) => {
    void navigate(customerRecordPath(order.data?.customerCode ?? ""), {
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
      <section className="mx-auto grid w-full max-w-xl min-w-0 gap-3">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Pedido #{order.data.id}
        </h1>
        <Alert tone="neutral">
          Este pedido não está mais em rascunho e não pode ser alterado.
        </Alert>
      </section>
    );

  return (
    <OrderEditor
      sessionKey={sessionKey}
      order={order.data}
      submission={submission}
    />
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
