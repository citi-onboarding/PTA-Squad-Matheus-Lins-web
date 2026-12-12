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
  return capitalize(longMonth(month));
}

/** `Agosto` from `agosto`. */
function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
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

/** `2026` from `2026-08`: the year of a month in the calendar. */
export function yearOf(month: string): string {
  return parts(month).year;
}

/** Each year of a history once, in the order of its months. */
export function yearsOf(months: readonly string[]): string[] {
  return [...new Set(months.map(yearOf))];
}

/** How a month compares with its year's average monthly revenue. */
export type VersusAverage = "above" | "below" | "within";

/**
 * How a month compares with the same month of the previous year (design D8):
 * the change in percent, `partial` for the last listed (still open) month; or
 * why there is none.
 */
export type LastYear =
  | { kind: "change"; percent: number; previousMonth: string; partial: boolean }
  | { kind: "no-data"; year: string }
  | { kind: "no-revenue"; previousMonth: string };

/**
 * A month of the calendar; `totalCents`, `versusAverage`, and `lastYear` are
 * absent when the API did not list it.
 */
export type CalendarMonth = {
  month: string;
  name: string;
  totalCents: number | undefined;
  versusAverage: VersusAverage | undefined;
  lastYear: LastYear | undefined;
};

/**
 * The twelve months of a year, January first, with their listed totals and
 * how each compares with the mean of the year's listed months (change
 * `f15-month-picker`, design D7). The comparison multiplies instead of
 * dividing, so no rounding of the mean decides it.
 */
export function calendarYear(
  year: string,
  months: readonly MonthTotal[],
): CalendarMonth[] {
  const { listed, sum } = listedInYear(year, months);
  const versus = (totalCents: number): VersusAverage => {
    const scaled = totalCents * listed.length;
    return scaled > sum ? "above" : scaled < sum ? "below" : "within";
  };
  return LONG.map((name, index) => {
    const month = monthOf(year, index);
    const totalCents = listed.find((item) => item.month === month)?.totalCents;
    return {
      month,
      name: capitalize(name),
      totalCents,
      versusAverage: totalCents === undefined ? undefined : versus(totalCents),
      lastYear:
        totalCents === undefined
          ? undefined
          : lastYearOf(month, totalCents, months),
    };
  });
}

/** The same month of the year before: `2025-08` from `2026-08`. */
function previousYearMonth(month: string): string {
  const { year, index } = parts(month);
  return monthOf(String(Number(year) - 1), index);
}

/** `2026-08` from the year and the month's index (0 for January). */
function monthOf(year: string, index: number): string {
  return `${year}-${String(index + 1).padStart(2, "0")}`;
}

function lastYearOf(
  month: string,
  totalCents: number,
  months: readonly MonthTotal[],
): LastYear {
  const previousMonth = previousYearMonth(month);
  const previous = months.find((item) => item.month === previousMonth);
  if (previous === undefined)
    return { kind: "no-data", year: yearOf(previousMonth) };
  if (previous.totalCents === 0) return { kind: "no-revenue", previousMonth };
  return {
    kind: "change",
    percent: ((totalCents - previous.totalCents) / previous.totalCents) * 100,
    previousMonth,
    // The API lists up to the current month, which is still open (D8).
    partial: months.at(-1)?.month === month,
  };
}

const changePercent = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

/**
 * `+12,4% vs. jan/2025`, with ` (parcial)` for the open month, or why there is
 * no comparison: `Sem dados de 2024`, `Sem faturamento em mar/2025`.
 */
export function lastYearText(lastYear: LastYear): string {
  if (lastYear.kind === "no-data") return `Sem dados de ${lastYear.year}`;
  if (lastYear.kind === "no-revenue")
    return `Sem faturamento em ${monthLabel(lastYear.previousMonth)}`;
  const change = `${changePercent.format(lastYear.percent)}% vs. ${monthLabel(lastYear.previousMonth)}`;
  return lastYear.partial ? `${change} (parcial)` : change;
}

/**
 * The year's average monthly revenue in cents, rounded to the nearest cent:
 * the mean of every month the API listed in that year (design D7). Only the
 * line under the calendar shows it; the tags compare without rounding.
 */
export function averageOfYear(
  year: string,
  months: readonly MonthTotal[],
): number {
  const { listed, sum } = listedInYear(year, months);
  return listed.length === 0 ? 0 : Math.round(sum / listed.length);
}

/** The months the API listed in a year and the sum of their revenue. */
function listedInYear(
  year: string,
  months: readonly MonthTotal[],
): { listed: MonthTotal[]; sum: number } {
  const listed = months.filter((item) => yearOf(item.month) === year);
  return {
    listed,
    sum: listed.reduce((total, item) => total + item.totalCents, 0),
  };
}
