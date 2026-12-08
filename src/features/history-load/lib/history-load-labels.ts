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

const integer = new Intl.NumberFormat("pt-BR");

export function formatCount(value: number): string {
  return integer.format(value);
}
