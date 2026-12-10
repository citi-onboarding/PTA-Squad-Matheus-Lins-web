import { useSearchParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { ContractNoticesPage } from "@/features/contracts/components/contract-notices-page";
import { ContractsPage } from "@/features/contracts/components/contracts-page";
import { isContractStatus } from "@/features/contracts/types/contract";
import type { ContractFilter } from "@/features/contracts/types/contract";

/**
 * `/contratos?situacao=&cliente=`: the filters live in the URL, so a reload
 * keeps them; an unknown state means all (design D2). Renders inside
 * RequireRole, so the session is loaded and the user is the manager.
 */
export function ContractsRoute() {
  const [params, setParams] = useSearchParams();
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  const status = params.get("situacao");
  const filter: ContractFilter = {
    status: isContractStatus(status) ? status : undefined,
    customerCode: params.get("cliente") || undefined,
  };

  return (
    <ContractsPage
      sessionKey={token}
      filter={filter}
      onFilterChange={(next) => {
        const search: Record<string, string> = {};
        if (next.status) search.situacao = next.status;
        if (next.customerCode) search.cliente = next.customerCode;
        setParams(search, { replace: true });
      }}
    />
  );
}

/**
 * `/contratos/avisos`: the notice queue and its handling (F22, US-022).
 * Renders inside RequireRole, so the user is the manager.
 */
export function ContractNoticesRoute() {
  const { data: user, token } = useSession();
  if (!user || !token) return null;
  return <ContractNoticesPage sessionKey={token} />;
}
