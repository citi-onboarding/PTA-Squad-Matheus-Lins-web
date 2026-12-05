import { RefreshCw } from "lucide-react";

import { Button } from "@/shared/components/workspace-controls";

/** The record's data time and the Atualizar button (F03, US-003). */
export function RecordFreshness({
  dataTime,
  refreshed,
  busy,
  onRefresh,
}: {
  /** The record's `lastUpdatedAt`, already formatted. */
  dataTime: string;
  /** Whether a refresh succeeded on this page. */
  refreshed: boolean;
  busy: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2">
      <p className="text-text-secondary text-sm tabular-nums">
        {refreshed ? "Atualizado em" : "Dados de"} {dataTime}
      </p>
      <Button variant="secondary" busy={busy} onClick={onRefresh}>
        <RefreshCw aria-hidden="true" className="size-4 shrink-0" />
        Atualizar
      </Button>
    </div>
  );
}
