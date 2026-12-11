import { useParams, useSearchParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { ForwardToFinanceButton } from "@/features/finance-approval/components/forward-to-finance-button";
import { NewOrderPage } from "@/features/order-draft/components/new-order-page";
import {
  OrderNotFoundPage,
  OrderPage,
} from "@/features/order-draft/components/order-page";

// Both routes render inside RequireRole("new-order"), so the session is
// loaded. The session token keys the order cache (RN-08).

/** `/pedidos/novo?cliente=`: opens the seller's order for the customer. */
export function NewOrderRoute() {
  const [params] = useSearchParams();
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  return (
    <NewOrderPage sessionKey={token} customerCode={params.get("cliente")} />
  );
}

/** `/pedidos/:id`: the order draft screen. */
export function OrderRoute() {
  const { id = "" } = useParams();
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  // Only a positive whole number can be an order (the API refuses 0): no
  // request otherwise.
  if (!/^[1-9]\d*$/.test(id)) return <OrderNotFoundPage />;
  return (
    <OrderPage
      key={id}
      sessionKey={token}
      id={Number(id)}
      forwardAction={(orderId, prepare) => (
        <ForwardToFinanceButton
          sessionKey={token}
          orderId={orderId}
          prepare={prepare}
        />
      )}
    />
  );
}
