import { Link, useNavigate } from "react-router-dom";

import {
  Alert,
  Button,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { openCustomerError } from "../lib/order-view";
import { useOpenOrder } from "../queries/use-open-order";

/**
 * `/pedidos/novo?cliente=`: opens the seller's order for the customer and moves
 * to its address, replacing this entry so Back does not post again (US-005).
 */
export function NewOrderPage({
  sessionKey,
  customerCode,
}: {
  sessionKey: string;
  customerCode: string | null;
}) {
  const client = useApiClient();
  const navigate = useNavigate();
  const open = useOpenOrder(client, sessionKey, customerCode, (orderId) => {
    void navigate(`/pedidos/${orderId}`, { replace: true });
  });
  const final = open.error ? openCustomerError(open.error) : undefined;

  return (
    <section className="mx-auto grid w-full max-w-xl min-w-0 gap-4">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Novo pedido
      </h1>
      {!customerCode ? (
        <>
          <p className="text-text-secondary">
            Escolha um cliente na busca para começar um pedido.
          </p>
          <Link
            to="/clientes"
            className="text-text-accent inline-flex min-h-11 items-center font-semibold underline"
          >
            Ir para a busca de clientes
          </Link>
        </>
      ) : final ? (
        <Alert>{final}</Alert>
      ) : open.error ? (
        <div className="grid justify-items-start gap-3">
          <Alert>Não foi possível abrir o pedido.</Alert>
          <Button variant="secondary" onClick={open.retry}>
            Tentar de novo
          </Button>
        </div>
      ) : (
        <LoadingIndicator />
      )}
    </section>
  );
}
