import { useSearchParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { HistoryLoadPage } from "@/features/history-load/components/history-load-page";
import {
  isHistoryLoadFile,
  isIssueTreatment,
} from "@/features/history-load/types/history-load";
import type { IssueFilter } from "@/features/history-load/types/history-load";

/**
 * `/admin/carga?arquivo=&tratamento=&motivo=&pagina=`: the filters live in the
 * address, so a reload keeps them (F12, design D1). Renders inside
 * RequireRole, so the session is loaded and the user is the administrator.
 */
export function HistoryLoadRoute() {
  const [params, setParams] = useSearchParams();
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  const file = params.get("arquivo");
  const treatment = params.get("tratamento");
  const page = Number(params.get("pagina"));
  const filter: IssueFilter = {
    file: isHistoryLoadFile(file) ? file : undefined,
    treatment: isIssueTreatment(treatment) ? treatment : undefined,
    reason: params.get("motivo") || undefined,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };

  return (
    <HistoryLoadPage
      sessionKey={token}
      filter={filter}
      onFilterChange={(next) => {
        const search: Record<string, string> = {};
        if (next.file) search.arquivo = next.file;
        if (next.treatment) search.tratamento = next.treatment;
        if (next.reason) search.motivo = next.reason;
        if (next.page > 1) search.pagina = String(next.page);
        setParams(search, { replace: true });
      }}
    />
  );
}
