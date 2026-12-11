import { ApiError } from "@/shared/lib/api/errors";
import { parseAbsolute } from "@/shared/lib/datetime";
import {
  formatRecifeDate,
  formatRecifeDateTime,
} from "@/shared/lib/format-recife";

import { churnBandSchema } from "../types/churn-risk";
import type {
  ChurnBand,
  ChurnLastContact,
  ChurnRiskAddressFilters,
  ChurnRiskFilters,
  ChurnRiskItem,
} from "../types/churn-risk";

export type BandTone = "error" | "warning" | "neutral";
export type FilterOption = { value: string; label: string };

/** The most characters a contact note may have (backend F27). */
export const NOTE_MAX_LENGTH = 500;

/** DESIGN.md "Domain status mapping" for churn bands. */
const bandViews: Record<ChurnBand, { label: string; tone: BandTone }> = {
  HIGH: { label: "Alto", tone: "error" },
  MEDIUM: { label: "Médio", tone: "warning" },
  LOW: { label: "Baixo", tone: "neutral" },
};

/** The band selector's choices: "Alto e médio" (empty) and the three bands. */
export const BAND_FILTER_OPTIONS: readonly FilterOption[] = [
  { value: "", label: "Alto e médio" },
  ...churnBandSchema.options.map((band) => ({
    value: band,
    label: bandViews[band].label,
  })),
];

/** A band from the address, or undefined ("Alto e médio") when it is not one. */
export function bandFrom(value: string | null): ChurnBand | undefined {
  const parsed = churnBandSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

/** The pt-BR label and DESIGN.md variant of a churn band. */
export function bandView(band: ChurnBand): { label: string; tone: BandTone } {
  return bandViews[band];
}

/**
 * "Patrícia Lins (V01)"; only the code when the seller has no user or when the
 * name is the code, as the ERP sends it ("Patrícia Lins").
 */
export function sellerLabel(seller: ChurnRiskItem["seller"]): string {
  return seller.name && seller.name !== seller.code
    ? `${seller.name} (${seller.code})`
    : seller.code;
}

/** The last purchase date in Recife, or "Sem compras". */
export function lastPurchaseText(lastPurchaseAt: string | null): string {
  return lastPurchaseAt
    ? formatRecifeDate(parseAbsolute(lastPurchaseAt))
    : "Sem compras";
}

/** "04/12/2026 às 14:30 · Patrícia Lins", or "Sem contato registrado". */
export function lastContactText(contact: ChurnLastContact | null): string {
  if (!contact) return "Sem contato registrado";
  const when = formatRecifeDateTime(parseAbsolute(contact.contactedAt));
  return `${when} · ${contact.user.name}`;
}

/** "Calculado em 01/12/2026". */
export function calculatedText(calculatedAt: string): string {
  return `Calculado em ${formatRecifeDate(parseAbsolute(calculatedAt))}`;
}

/** "Contato registrado em 06/12/2026 às 14:30." */
export function contactConfirmation(contactedAt: string): string {
  return `Contato registrado em ${formatRecifeDateTime(parseAbsolute(contactedAt))}.`;
}

const byLabel = (a: FilterOption, b: FilterOption) =>
  a.label.localeCompare(b.label, "pt-BR");

/** The distinct sellers and segments of the listed customers, by label. */
export function filterOptions(items: readonly ChurnRiskItem[]): {
  sellers: FilterOption[];
  segments: FilterOption[];
} {
  const sellers = new Map<string, string>();
  const segments = new Set<string>();
  for (const item of items) {
    sellers.set(item.seller.code, sellerLabel(item.seller));
    segments.add(item.segment);
  }
  return {
    sellers: [...sellers]
      .map(([value, label]) => ({ value, label }))
      .sort(byLabel),
    segments: [...segments]
      .map((value) => ({ value, label: value }))
      .sort(byLabel),
  };
}

/**
 * The two listings a page asks for: the one shown, with every chosen filter,
 * and the band alone, whose customers give the seller and segment options.
 * Without a seller or segment both are the same listing.
 */
export function listingFilters({
  band,
  sellerCode,
  segment,
}: ChurnRiskAddressFilters): {
  shown: ChurnRiskFilters;
  ofBand: ChurnRiskFilters;
} {
  const ofBand: ChurnRiskFilters = band ? { band } : {};
  return {
    shown: {
      ...ofBand,
      ...(sellerCode && { sellerCode }),
      ...(segment && { segment }),
    },
    ofBand,
  };
}

/**
 * "Todos" and the options, keeping a chosen value the loaded customers lack
 * (a shared link), so the select never loses it.
 */
export function selectOptions(
  options: readonly FilterOption[],
  chosen: string,
): FilterOption[] {
  const kept =
    !chosen || options.some((option) => option.value === chosen)
      ? options
      : [...options, { value: chosen, label: chosen }];
  return [{ value: "", label: "Todos" }, ...kept];
}

/** Why a note cannot be sent, or undefined when it can. */
export function noteError(note: string): string | undefined {
  return note.trim().length > NOTE_MAX_LENGTH
    ? `A nota pode ter até ${String(NOTE_MAX_LENGTH)} caracteres.`
    : undefined;
}

/** The Portuguese message for a failed contact; never the API's own text. */
export function contactErrorMessage(error: unknown): string {
  return error instanceof ApiError && error.status === 404
    ? "Este cliente não está mais disponível para você."
    : "Não foi possível registrar o contato. Tente de novo.";
}

/** How many high-risk customers the seller's block shows before "Ver todos". */
export const HIGH_RISK_PREVIEW_SIZE = 5;

/** A band listing as the seller's block sees it: its items, or why there are none yet. */
export type BandAnswer = readonly ChurnRiskItem[] | "pending" | "error";

/** What the seller's high-risk block shows. */
export type HighRiskBlockState =
  "loading" | "list" | "empty" | "hidden" | "error";

/** The customers the block shows: the first five, or all once expanded. */
export function previewItems(
  items: readonly ChurnRiskItem[],
  expanded: boolean,
): readonly ChurnRiskItem[] {
  return expanded ? items : items.slice(0, HIGH_RISK_PREVIEW_SIZE);
}

/** "Ver todos (N)" or "Mostrar menos"; undefined when every customer fits. */
export function expandLabel(
  total: number,
  expanded: boolean,
): string | undefined {
  if (total <= HIGH_RISK_PREVIEW_SIZE) return undefined;
  return expanded ? "Mostrar menos" : `Ver todos (${String(total)})`;
}

/**
 * The block state from the band answers, read high, medium, low: the first
 * band that fails or is still loading decides; high customers are listed; a
 * medium or low customer proves a calculation without high risk; three empty
 * bands mean no calculation (F28 decision of 2026-12-09).
 */
export function highRiskBlockState({
  high,
  medium,
  low,
}: {
  high: BandAnswer;
  medium: BandAnswer;
  low: BandAnswer;
}): HighRiskBlockState {
  for (const [index, answer] of [high, medium, low].entries()) {
    if (answer === "error") return "error";
    if (answer === "pending") return "loading";
    if (answer.length > 0) return index === 0 ? "list" : "empty";
  }
  return "hidden";
}
