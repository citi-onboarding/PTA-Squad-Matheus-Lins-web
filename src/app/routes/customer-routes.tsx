import { useParams, useSearchParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { canAccess } from "@/features/auth/lib/role-access";
import { CustomerRiskBlock } from "@/features/churn-risks/components/customer-risk-block";
import { SellerHighRiskBlock } from "@/features/churn-risks/components/seller-high-risk-block";
import { CustomerRecordPage } from "@/features/customer-lookup/components/customer-record-page";
import { CustomerSearchPage } from "@/features/customer-lookup/components/customer-search-page";
import { CustomerOrdersBlock } from "@/features/order-tracking/components/customer-orders-block";

// Both routes render inside RequireRole, so the session is loaded. The session
// token keys the customer cache: each sign-in starts with fresh customer data,
// even for the same user with another role (RN-08). The token lives in memory
// and in sessionStorage (F01, backend ADR 0005); it is never logged.

/**
 * `/clientes?q=`: the term lives in the URL; the seller is shown to managers
 * and finance; the seller's high-risk customers on top, for the seller only
 * (F28, US-028).
 */
export function CustomerSearchRoute() {
  const [params, setParams] = useSearchParams();
  const { data: user, token } = useSession();
  const term = params.get("q") ?? "";
  if (!user || !token) return null;

  return (
    <CustomerSearchPage
      sessionKey={token}
      term={term}
      // Replace, not push: the search runs while typing, one entry per pause
      // would fill the browser history.
      onSearch={(next) => setParams(next ? { q: next } : {}, { replace: true })}
      showSeller={user.role === "MANAGER" || user.role === "FINANCE"}
      highlights={
        user.role === "SELLER" && <SellerHighRiskBlock sessionKey={token} />
      }
    />
  );
}

/**
 * `/clientes/:code`: Novo pedido only for roles allowed on the new-order page;
 * the portal orders block only for roles allowed on Meus pedidos (F09); the
 * churn risk block for every role, with Marcar contato for the seller (F27).
 */
export function CustomerRecordRoute() {
  const { code = "" } = useParams();
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  return (
    <CustomerRecordPage
      sessionKey={token}
      code={code}
      canOrder={canAccess(user.role, "new-order")}
      orders={
        canAccess(user.role, "orders") && (
          <CustomerOrdersBlock sessionKey={token} customerCode={code} />
        )
      }
      risk={(churnRisk) => (
        <CustomerRiskBlock
          key={code}
          sessionKey={token}
          customerCode={code}
          risk={churnRisk}
          canRecordContact={user.role === "SELLER"}
        />
      )}
    />
  );
}
