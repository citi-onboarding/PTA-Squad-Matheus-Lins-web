import { useSearchParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { ChurnRisksPage } from "@/features/churn-risks/components/churn-risks-page";
import { bandFrom } from "@/features/churn-risks/lib/churn-risk-view";

// Renders inside RequireRole("churn-risks"), so the session is loaded. The
// session token keys the churn risk cache (RN-08).

/**
 * `/clientes-em-risco?faixa=&vendedor=&segmento=`: the filters live in the
 * address; Marcar contato only for the manager (F27 task decision).
 */
export function ChurnRisksRoute() {
  const [params, setParams] = useSearchParams();
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  return (
    <ChurnRisksPage
      sessionKey={token}
      filters={{
        // An unknown band in the address means "Alto e médio".
        band: bandFrom(params.get("faixa")),
        // Trimmed, as the API compares them; blank means "Todos".
        sellerCode: (params.get("vendedor") ?? "").trim(),
        segment: (params.get("segmento") ?? "").trim(),
      }}
      canRecordContact={user.role === "MANAGER"}
      onFilter={({ band, sellerCode, segment }) =>
        setParams(
          {
            ...(band && { faixa: band }),
            ...(sellerCode && { vendedor: sellerCode }),
            ...(segment && { segmento: segment }),
          },
          { replace: true },
        )
      }
    />
  );
}
