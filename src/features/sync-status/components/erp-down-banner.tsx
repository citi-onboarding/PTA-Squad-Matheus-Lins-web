import { Alert } from "@/shared/components/workspace-controls";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import { useSyncSummary } from "../hooks/use-sync-summary";

/** Shown on every internal page while the ERP is down (US-002). */
export function ErpDownBanner() {
  const { data: summary } = useSyncSummary();
  if (!summary?.erpDown) return null;

  return (
    <Alert tone="warning">
      {summary.state === "synced"
        ? `O ERP está fora do ar. Você está vendo os dados de ${formatRecifeDateTime(summary.dataAt)}`
        : "O ERP está fora do ar. Ainda não há dados sincronizados do ERP."}
    </Alert>
  );
}
