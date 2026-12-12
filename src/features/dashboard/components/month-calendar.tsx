import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { buttonClassName } from "@/shared/components/button-styles";
import { glass } from "@/shared/components/record-styles";
import { reais } from "@/shared/lib/brl";
import { useMediaQuery } from "@/shared/lib/use-media-query";

import {
  averageOfYear,
  calendarYear,
  lastYearText,
  yearOf,
  yearsOf,
} from "../lib/month-view";
import type { CalendarMonth, LastYear, VersusAverage } from "../lib/month-view";
import type { MonthlyRevenue } from "../types/dashboard";

/** Four months per row from this width, two below (design D3). */
const WIDE = "(min-width: 768px)";

/** The tag of a month, by how it compares with the year's average (D7). */
const TAGS: Record<VersusAverage, { word: string; tone: string }> = {
  above: {
    word: "Acima",
    tone: "border-success text-success bg-success-surface",
  },
  below: {
    word: "Abaixo",
    tone: "border-error text-error bg-error-surface",
  },
  within: {
    word: "Dentro",
    tone: "border-neutral text-text-secondary bg-neutral-surface",
  },
};

/**
 * The calendar of months of "Evolução" (F15, US-015, card #45): one year at a
 * time, its twelve months with their revenue, and the year controls (change
 * `f15-month-picker`, design D1 to D5). Only the months the API listed can be
 * picked; the months are one Tab stop moved by the arrow keys.
 */
export function MonthCalendar({
  months,
  chosen,
  onPick,
  onClose,
}: {
  months: MonthlyRevenue["months"];
  chosen: string | undefined;
  onPick: (month: string) => void;
  onClose: () => void;
}) {
  const years = yearsOf(months.map((row) => row.month));
  /** A year turned by hand, kept only while the chosen month is the same. */
  const [turned, setTurned] = useState<{
    chosen: string | undefined;
    year: string;
  }>();
  // The calendar follows a month chosen anywhere, a bar included (D5).
  const start = chosen === undefined ? years.at(-1) : yearOf(chosen);
  const year =
    turned !== undefined && turned.chosen === chosen ? turned.year : start;
  /** The month holding the Tab stop, once the arrows moved it. */
  const [moved, setMoved] = useState<string>();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const headingId = useId();
  const row = useMediaQuery(WIDE) ? 4 : 2;

  const grid = year === undefined ? [] : calendarYear(year, months);
  const indexOf = (month: string | undefined) =>
    grid.findIndex((item) => item.month === month);
  const stop = tabStop(grid, [moved, chosen].map(indexOf));
  const stopMonth = grid[stop]?.month;

  // Opening moves the focus to the month holding the Tab stop (design D2).
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || stopMonth === undefined) return;
    opened.current = true;
    buttons.current.get(stopMonth)?.focus();
  }, [stopMonth]);

  if (year === undefined) return null;
  const at = years.indexOf(year);

  const turnTo = (index: number) => {
    const next = years[index];
    if (next === undefined) return;
    setTurned({ chosen, year: next });
    setMoved(undefined);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    const step = arrowStep(event.key, row);
    if (step === undefined || !(event.target instanceof HTMLButtonElement))
      return;
    const from = indexOf(event.target.dataset.month);
    if (from < 0) return;
    event.preventDefault();
    // Skip unavailable months; stop at the edges of the year (design D4).
    for (let index = from + step; index >= 0 && index < 12; index += step) {
      const item = grid[index];
      if (item !== undefined && isAvailable(item)) {
        setMoved(item.month);
        buttons.current.get(item.month)?.focus();
        return;
      }
    }
  };

  const yearButton = (label: string, index: number) => {
    const unavailable = years[index] === undefined;
    return (
      <button
        type="button"
        aria-disabled={unavailable}
        onClick={() => {
          if (!unavailable) turnTo(index);
        }}
        className={`${buttonClassName("secondary")} aria-disabled:bg-neutral-surface aria-disabled:text-text-secondary aria-disabled:cursor-not-allowed`}
      >
        {label}
      </button>
    );
  };

  return (
    <div
      onKeyDown={onKeyDown}
      className="border-control-border rounded-control-v2 bg-canvas-secondary grid min-w-0 gap-3 border bg-(image:--gradient-aurora) p-3"
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        {yearButton("Ano anterior", at - 1)}
        <h3 id={headingId} className="font-heading text-base font-bold">
          {year}
        </h3>
        {yearButton("Próximo ano", at + 1)}
      </div>
      <div
        role="group"
        aria-labelledby={headingId}
        className="grid grid-cols-2 gap-2 md:grid-cols-4"
      >
        {grid.map((item, index) => (
          <CalendarMonthButton
            key={item.month}
            item={item}
            year={year}
            chosen={item.month === chosen}
            tabStop={index === stop}
            register={(element) => {
              if (element) buttons.current.set(item.month, element);
              else buttons.current.delete(item.month);
            }}
            onPick={(month) => {
              setMoved(month);
              onPick(month);
            }}
          />
        ))}
      </div>
      <YearAverage year={year} cents={averageOfYear(year, months)} />
    </div>
  );
}

/**
 * How far an arrow key moves the focus: one month left or right, one row of
 * `row` months up or down (design D4); `undefined` for any other key.
 */
function arrowStep(key: string, row: number): number | undefined {
  if (key === "ArrowLeft") return -1;
  if (key === "ArrowRight") return 1;
  if (key === "ArrowUp") return -row;
  if (key === "ArrowDown") return row;
  return undefined;
}

/** Whether the API listed the month, so it can be picked. */
function isAvailable(item: CalendarMonth): boolean {
  return item.totalCents !== undefined;
}

/**
 * The month holding the Tab stop (design D4): the first available of the
 * preferred ones (the month the arrows moved to, then the chosen month),
 * otherwise the last available month of the year, or -1 when there is none.
 */
function tabStop(grid: readonly CalendarMonth[], preferred: number[]): number {
  const usable = (index: number) => {
    const item = grid[index];
    return item !== undefined && isAvailable(item);
  };
  return preferred.find(usable) ?? grid.findLastIndex(isAvailable);
}

/**
 * A month of the calendar on the KPI tiles' glass: its name, revenue, and tag,
 * named by its own text (design D3).
 */
function CalendarMonthButton({
  item,
  year,
  chosen,
  tabStop: holdsTabStop,
  register,
  onPick,
}: {
  item: CalendarMonth;
  year: string;
  chosen: boolean;
  tabStop: boolean;
  register: (element: HTMLButtonElement | null) => void;
  onPick: (month: string) => void;
}) {
  return (
    <button
      ref={register}
      type="button"
      data-month={item.month}
      disabled={!isAvailable(item)}
      aria-pressed={chosen}
      tabIndex={holdsTabStop ? 0 : -1}
      onClick={() => onPick(item.month)}
      className={`group rounded-card-v2 border-hairline shadow-card text-text hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary-tint disabled:bg-neutral-surface disabled:text-text-secondary grid min-h-11 min-w-0 content-start justify-items-start gap-1 border px-2.5 py-2.5 text-left disabled:border-transparent disabled:bg-none ${glass}`}
    >
      <span className="group-aria-pressed:text-primary block text-base font-bold">
        {item.name}
      </span>
      {item.totalCents !== undefined && (
        <span className="block text-sm font-semibold break-words tabular-nums">
          {reais(item.totalCents)}
        </span>
      )}
      {item.lastYear !== undefined && <LastYearLine lastYear={item.lastYear} />}
      {item.versusAverage !== undefined && (
        <AverageTag versus={item.versusAverage} year={year} />
      )}
    </button>
  );
}

/** The pill saying how a month compares with its year's average (D7). */
function AverageTag({ versus, year }: { versus: VersusAverage; year: string }) {
  const tag = TAGS[versus];
  return (
    <span
      className={`rounded-full border px-1.5 py-0.5 text-[10px] leading-snug font-normal ${tag.tone}`}
    >
      {tag.word} do faturamento médio de {year}
    </span>
  );
}

/**
 * The change from the same month of the previous year, under the revenue
 * (design D8): green when higher, red when lower, grey otherwise.
 */
function LastYearLine({ lastYear }: { lastYear: LastYear }) {
  return (
    <span
      className={`block text-xs font-semibold tabular-nums ${lastYearTone(lastYear)}`}
    >
      {lastYearText(lastYear)}
    </span>
  );
}

/** Green when the month grew, red when it fell, grey otherwise (D8). */
function lastYearTone(lastYear: LastYear): string {
  if (lastYear.kind !== "change" || lastYear.percent === 0)
    return "text-text-secondary";
  return lastYear.percent > 0 ? "text-success" : "text-error";
}

/** The line under the months: the shown year's average, to check the tags. */
function YearAverage({ year, cents }: { year: string; cents: number }) {
  return (
    <p className="text-text-secondary text-sm">
      O faturamento médio do ano de {year} é de{" "}
      <span className="text-text font-semibold tabular-nums">
        {reais(cents)}
      </span>
    </p>
  );
}
