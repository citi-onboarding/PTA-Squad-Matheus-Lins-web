import { reais } from "@/shared/lib/brl";

// F15 (US-015, RN-13): a `YYYY-MM` month of the API is split as text and
// written with fixed Portuguese names, never parsed as an instant (design D7).

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

const SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const LONG = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** Whether a text is a real month written as `YYYY-MM`. */
export function isMonth(value: string | null): value is string {
  return value !== null && MONTH.test(value);
}

function parts(month: string): { year: string; index: number } {
  const [year = "", number = ""] = month.split("-");
  return { year, index: Number(number) - 1 };
}

/** `jan/2025` from `2025-01`: the month in the equivalent table. */
export function monthLabel(month: string): string {
  const { year, index } = parts(month);
  return `${SHORT[index]}/${year}`;
}

/** `jan 2026` on January, `fev` otherwise: the label under a bar. */
export function axisLabel(month: string): string {
  const { year, index } = parts(month);
  return index === 0 ? `${SHORT[index]} ${year}` : (SHORT[index] ?? "");
}

/** `Agosto de 2026` from `2026-08`: the heading of a month's detail. */
export function monthTitle(month: string): string {
  const name = longMonth(month);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function longMonth(month: string): string {
  const { year, index } = parts(month);
  return `${LONG[index]} de ${year}`;
}

/** `agosto de 2026, R$ 123.456,78`: what a bar announces. */
export function barName(month: string, totalCents: number): string {
  return `${longMonth(month)}, ${reais(totalCents)}`;
}

type MonthTotal = { month: string; totalCents: number };

/** The last month with revenue, or `undefined` when none has any. */
export function lastMonthWithRevenue(
  months: readonly MonthTotal[],
): string | undefined {
  return months.findLast((item) => item.totalCents > 0)?.month;
}

/**
 * The month to show: the one asked in the address when the API listed it,
 * otherwise the last month with revenue (design D1, D2).
 */
export function chosenMonth(
  months: readonly MonthTotal[],
  asked: string | undefined,
): string | undefined {
  if (asked && months.some((item) => item.month === asked)) return asked;
  return lastMonthWithRevenue(months);
}

/** The narrowest standing bar and the gap between bars (design D3). */
export const STANDING_BAR_PX = 28;
export const BAR_GAP_PX = 4;

/**
 * Whether the bars stand side by side: only when the measured chart width
 * gives every bar at least 28 px, with 4 px between them (design D3). Before
 * the width is measured they lie, because that layout always fits.
 */
export function standingBars(
  width: number | undefined,
  months: number,
): boolean {
  if (width === undefined) return false;
  return width >= months * STANDING_BAR_PX + (months - 1) * BAR_GAP_PX;
}

/** The round multipliers of a reference-line step (design D9). */
const ROUND_STEPS = [1, 2, 2.5, 5, 10];

/**
 * The round amounts of the reference lines, in cents: at most `most` lines,
 * the last at or above the largest month (design D9).
 */
export function valueTicks(maxCents: number, most: number): number[] {
  if (maxCents <= 0) return [];
  const least = maxCents / most;
  const base = 10 ** Math.floor(Math.log10(least));
  const step =
    ROUND_STEPS.map((round) => round * base).find((each) => each >= least) ??
    10 * base;
  const count = Math.ceil(maxCents / step);
  return Array.from({ length: count }, (_, index) => (index + 1) * step);
}

const compactReais = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
});

/** `R$ 40 mil`, `R$ 1,5 mi`: the amount of a reference line (RN-13). */
export function shortReais(cents: number): string {
  return compactReais.format(cents / 100);
}

/** `2026-2` for July to December 2026 (design D5). */
export function semesterOf(month: string): string {
  const { year, index } = parts(month);
  return `${year}-${index < 6 ? 1 : 2}`;
}

/** Each semester of a history once, in the order of its months. */
export function semestersOf(months: readonly string[]): string[] {
  return [...new Set(months.map(semesterOf))];
}

/** `2º semestre de 2026` from `2026-2`. */
export function semesterTitle(semester: string): string {
  const [year = "", half = ""] = semester.split("-");
  return `${half}º semestre de ${year}`;
}
