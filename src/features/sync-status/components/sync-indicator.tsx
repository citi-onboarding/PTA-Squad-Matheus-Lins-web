import { CircleAlert } from "lucide-react";

import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import { useSyncSummary } from "../hooks/use-sync-summary";

/** Header text with the last ERP sync; never blocks the page (US-002). */
export function SyncIndicator() {
  const summary = useSyncSummary();

  const text = summary.isPending
    ? "Verificando sincronização…"
    : summary.isError
      ? "Sincronização indisponível"
      : summary.data.state === "never"
        ? "Ainda não sincronizado com o ERP"
        : `Sincronizado com o ERP em ${formatRecifeDateTime(summary.data.dataAt)}`;
  const erpDown = summary.data?.erpDown ?? false;

  return (
    <p className="text-text-secondary flex min-w-0 items-center gap-2 text-sm">
      {erpDown ? (
        <CircleAlert
          role="img"
          aria-label="ERP fora do ar"
          className="text-error size-4 shrink-0"
        />
      ) : (
        <span
          aria-hidden="true"
          className={`size-2 shrink-0 rounded-full ${summary.isSuccess ? "bg-success" : "bg-warning"}`}
        />
      )}
      <span className="wrap-anywhere">{text}</span>
    </p>
  );
}
