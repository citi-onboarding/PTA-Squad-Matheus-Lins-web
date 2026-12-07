import type { IssueTreatment } from "../types/history-load";

/** How the portal names a treatment (F12, US-012). */
export const TREATMENT_LABELS: Record<IssueTreatment, string> = {
  PENDING: "Pendente",
  DISCARDED: "Descartada",
  CORRECTED: "Corrigida",
};

export const TREATMENT_TONES = {
  PENDING: "warning",
  DISCARDED: "neutral",
  CORRECTED: "success",
} as const satisfies Record<IssueTreatment, string>;

const dateTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  dateStyle: "short",
  timeStyle: "short",
});

/** "28/11/2026 às 10:00", in Recife time. */
export function formatRunTime(iso: string): string {
  return dateTime.format(new Date(iso)).replace(", ", " às ");
}

const integer = new Intl.NumberFormat("pt-BR");

export function formatCount(value: number): string {
  return integer.format(value);
}
