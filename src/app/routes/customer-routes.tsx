import { useParams, useSearchParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { canAccess } from "@/features/auth/lib/role-access";
import { CustomerRecordPage } from "@/features/customer-lookup/components/customer-record-page";
import { CustomerSearchPage } from "@/features/customer-lookup/components/customer-search-page";

// Both routes render inside RequireRole, so the session user is loaded.

/** `/clientes?q=`: the term lives in the URL; the seller is shown to managers and finance. */
export function CustomerSearchRoute() {
  const [params, setParams] = useSearchParams();
  const { data: user } = useSession();
  const term = params.get("q") ?? "";
  if (!user) return null;

  return (
    <CustomerSearchPage
      key={term}
      viewerId={user.id}
      term={term}
      onSearch={(next) => setParams(next ? { q: next } : {})}
      showSeller={user.role === "MANAGER" || user.role === "FINANCE"}
    />
  );
}

/** `/clientes/:code`: Novo pedido only for roles allowed on the new-order page. */
export function CustomerRecordRoute() {
  const { code = "" } = useParams();
  const { data: user } = useSession();
  if (!user) return null;

  return (
    <CustomerRecordPage
      viewerId={user.id}
      code={code}
      canOrder={canAccess(user.role, "new-order")}
    />
  );
}
