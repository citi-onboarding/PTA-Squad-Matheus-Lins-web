import { useSearchParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { DashboardPage } from "@/features/dashboard/components/dashboard-page";
import {
  isCivilDate,
  todayInRecife,
} from "@/features/dashboard/lib/dashboard-view";

/**
 * `/painel?semana=&vendedor=&mes=`: the chosen week, seller, and month live
 * in the address, so a reload or an error keeps them (F13 design D1, F15
 * design D1). The page decides whether `mes` is one of the listed months. Renders
 * inside RequireRole, so the session is loaded and the role may see it.
 */
export function DashboardRoute() {
  const [params, setParams] = useSearchParams();
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  const week = params.get("semana");
  // A week after today is not offered, so it is not read from the address.
  const known = isCivilDate(week) && week <= todayInRecife();

  return (
    <DashboardPage
      sessionKey={token}
      filters={{
        week: known ? week : undefined,
        sellerCode: params.get("vendedor") || undefined,
        month: params.get("mes") || undefined,
      }}
      onFiltersChange={(next) => {
        const search: Record<string, string> = {};
        if (next.week) search.semana = next.week;
        if (next.sellerCode) search.vendedor = next.sellerCode;
        if (next.month) search.mes = next.month;
        setParams(search, { replace: true });
      }}
    />
  );
}
