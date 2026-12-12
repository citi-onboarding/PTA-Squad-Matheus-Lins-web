import type { UseQueryResult } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";

import { buttonClassName } from "@/shared/components/button-styles";
import { LoadingIndicator } from "@/shared/components/workspace-controls";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import type { MonthlyRevenue, MonthRevenue } from "../types/dashboard";
import { MonthCalendar } from "./month-calendar";
import { MonthRevenue as MonthDetail } from "./month-revenue";
import { MonthTable } from "./month-table";
import { RetryAlert } from "./retry-alert";
import { RevenueBars } from "./revenue-bars";

/** The panel below the controls: the equivalent table or the calendar. */
type Panel = "table" | "calendar";

/**
 * "Evolução" (F15, US-015): the revenue of every month as bars, the
 * equivalent table and the calendar of months behind two disclosures (change
 * `f15-month-picker`, design D2), and the chosen month's detail.
 */
export function MonthlyEvolution({
  monthly,
  detail,
  chosen,
  onChoose,
}: {
  monthly: UseQueryResult<MonthlyRevenue>;
  detail: UseQueryResult<MonthRevenue>;
  chosen: string | undefined;
  onChoose: (month: string) => void;
}) {
  /** The one panel open below the controls, if any (design D2). */
  const [panel, setPanel] = useState<Panel>();
  const calendarToggle = useRef<HTMLButtonElement>(null);
  const tableId = useId();
  const calendarId = useId();
  const tableOpen = panel === "table";
  const calendarOpen = panel === "calendar";
  const toggle = (which: Panel) =>
    setPanel(panel === which ? undefined : which);
  const closeCalendar = () => {
    setPanel(undefined);
    calendarToggle.current?.focus();
  };
  return (
    <section
      aria-labelledby="dashboard-evolution"
      className="grid min-w-0 gap-4"
    >
      <div className="grid gap-1">
        <h2 id="dashboard-evolution" className="font-heading text-lg font-bold">
          Evolução
        </h2>
        {monthly.isSuccess && (
          <p className="text-text-secondary text-sm">
            {monthly.data.lastSyncAt
              ? `Atualizado em ${formatRecifeDateTime(parseAbsolute(monthly.data.lastSyncAt))}`
              : "ERP ainda não sincronizado"}
          </p>
        )}
      </div>
      {monthly.isPending ? (
        <LoadingIndicator label="Carregando a evolução do faturamento…" />
      ) : monthly.isError ? (
        <RetryAlert
          message="Não foi possível carregar a evolução do faturamento."
          onRetry={() => void monthly.refetch()}
        />
      ) : (
        <>
          <RevenueBars
            months={monthly.data.months}
            chosen={chosen}
            onChoose={onChoose}
          />
          <div className="flex min-w-0 flex-wrap gap-2">
            <DisclosureButton
              open={tableOpen}
              controls={tableId}
              onToggle={() => toggle("table")}
            >
              {tableOpen ? "Ocultar tabela" : "Ver como tabela"}
            </DisclosureButton>
            {monthly.data.months.length > 0 && (
              <DisclosureButton
                ref={calendarToggle}
                open={calendarOpen}
                controls={calendarId}
                onToggle={() => toggle("calendar")}
              >
                {calendarOpen ? "Ocultar calendário" : "Ver como calendário"}
              </DisclosureButton>
            )}
          </div>
          <div id={calendarId} hidden={!calendarOpen} className="min-w-0">
            {calendarOpen && (
              <MonthCalendar
                months={monthly.data.months}
                chosen={chosen}
                onPick={onChoose}
                onClose={closeCalendar}
              />
            )}
          </div>
          <MonthTable
            id={tableId}
            open={tableOpen}
            months={monthly.data.months}
            chosen={chosen}
            onChoose={onChoose}
          />
          {chosen === undefined ? null : detail.isPending ? (
            <LoadingIndicator label="Carregando o mês…" />
          ) : detail.isError ? (
            <RetryAlert
              message="Não foi possível carregar o mês."
              onRetry={() => void detail.refetch()}
            />
          ) : (
            <MonthDetail detail={detail.data} />
          )}
        </>
      )}
    </section>
  );
}

/** A button that shows and hides the panel it controls (design D2). */
function DisclosureButton({
  ref,
  open,
  controls,
  onToggle,
  children,
}: {
  ref?: Ref<HTMLButtonElement>;
  open: boolean;
  controls: string;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
      className={buttonClassName("secondary")}
    >
      {children}
    </button>
  );
}
