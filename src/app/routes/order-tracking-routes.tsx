import { useParams, useSearchParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { ForwardToFinanceButton } from "@/features/finance-approval/components/forward-to-finance-button";
import { CancelOrderButton } from "@/features/order-draft/components/cancel-order-button";
import { MyOrdersPage } from "@/features/order-tracking/components/my-orders-page";
import {
  OrderDetailNotFoundPage,
  OrderDetailPage,
} from "@/features/order-tracking/components/order-detail-page";
import { trackedStatusFrom } from "@/features/order-tracking/lib/order-tracking-view";

// Both routes render inside RequireRole("orders"), so the session is loaded.
// The session token keys the order cache (RN-08).

/** `/pedidos?q=&status=`: the filters live in the address. */
export function MyOrdersRoute() {
  const [params, setParams] = useSearchParams();
  const { data: user, token } = useSession();
  if (!user || !token) return null;
  // Task #36 (US-010, §4.2): the manager and finance see the whole team.
  const team = user.role === "MANAGER" || user.role === "FINANCE";
  const vendedor = params.get("vendedor") ?? "";

  return (
    <MyOrdersPage
      sessionKey={token}
      team={team}
      // Only a positive whole number can be a seller: anything else is "Todos".
      seller={/^[1-9]\d*$/.test(vendedor) ? Number(vendedor) : undefined}
      // Trimmed and limited like a typed text, so a shared link cannot send
      // the API a text it refuses.
      q={(params.get("q") ?? "").trim().slice(0, 100)}
      // An unknown status in the address means "Todos".
      status={trackedStatusFrom(params.get("status"))}
      // Replace, not push: the text filter runs while typing.
      onFilter={({ q, status, seller }) =>
        setParams(
          {
            ...(q && { q }),
            ...(status && { status }),
            ...(seller !== undefined && { vendedor: String(seller) }),
          },
          { replace: true },
        )
      }
    />
  );
}

/** `/pedidos/:id/detalhes`: the read-only order detail. */
export function OrderDetailRoute() {
  const { id = "" } = useParams();
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  // Only a positive whole number can be an order: no request otherwise.
  if (!/^[1-9]\d*$/.test(id)) return <OrderDetailNotFoundPage />;
  return (
    <OrderDetailPage
      key={id}
      sessionKey={token}
      id={Number(id)}
      cancelAction={(orderId) => (
        <CancelOrderButton sessionKey={token} orderId={orderId} />
      )}
      forwardAction={(orderId) => (
        <ForwardToFinanceButton sessionKey={token} orderId={orderId} />
      )}
    />
  );
}
