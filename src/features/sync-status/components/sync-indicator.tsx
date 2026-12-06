import { CircleAlert } from "lucide-react";

import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import { useSyncSummary } from "../hooks/use-sync-summary";

type Tone = "neutral" | "success" | "warning" | "error";

const toneStyles: Record<Tone, string> = {
  neutral: "border-control-border bg-white/4 text-text-secondary",
  success: "border-success/30 bg-success/8 text-success",
  warning: "border-warning/35 bg-warning/8 text-warning",
  error: "border-error/40 bg-error/8 text-error",
};

/**
 * The status strip with the last ERP sync (US-002, MR2-04): a green pill when
 * synced, yellow when unknown or never synced, red when the ERP is down. It
 * never blocks the page.
 */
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
  const tone: Tone = summary.isPending
    ? "neutral"
    : erpDown
      ? "error"
      : summary.isSuccess && summary.data.state === "synced"
        ? "success"
        : "warning";

  return (
    <p
      role="status"
      aria-label="Sincronização com o ERP"
      data-tone={tone}
      className={`rounded-pill inline-flex max-w-full min-w-0 items-center gap-2 border px-3 py-1.5 text-sm ${toneStyles[tone]}`}
    >
      {erpDown ? (
        <CircleAlert
          role="img"
          aria-label="ERP fora do ar"
          className="text-error size-4 shrink-0"
        />
      ) : (
        <span
          aria-hidden="true"
          className={`size-2 shrink-0 rounded-full ${tone === "success" ? "bg-success" : tone === "neutral" ? "bg-text-secondary" : "bg-warning"}`}
        />
      )}
      <span className="wrap-anywhere">{text}</span>
    </p>
  );
}
