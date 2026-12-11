import type { CSSProperties, ReactNode } from "react";

import { useMotionPreference } from "@/shared/lib/motion-preference";

import { useElementWidth } from "../hooks/use-element-width";
import {
  axisLabel,
  barName,
  monthLabel,
  shortReais,
  standingBars,
  valueTicks,
} from "../lib/month-view";
import type { MonthlyRevenue } from "../types/dashboard";

type Month = MonthlyRevenue["months"][number];

/** A month ready to draw: its length is a percentage of the last line. */
type Bar = { item: Month; selected: boolean; length: number };

/** What both layouts share: the bars, the lines, and how to draw a bar. */
type LayoutProps = {
  bars: Bar[];
  ticks: number[];
  /** Where an amount sits, as a percentage of the last line. */
  at: (cents: number) => number;
  motion: boolean;
  onChoose: (month: string) => void;
};

/** Each standing bar starts `j × 28 ms` after the first (DESIGN.md "barup"). */
const BAR_STAGGER_MS = 28;

/** The 4rem column of the line amounts beside standing bars (design D9). */
const AMOUNT_COLUMN_PX = 64;

/** At most 5 reference lines beside standing bars, 3 above lying ones. */
const STANDING_LINES = 5;
const LYING_LINES = 3;

const BARS_NAME = "Barras do faturamento mês a mês";

/** A reference line: white at low opacity, behind the bars (design D9). */
const LINE_CLASS = "absolute bg-white/10";
const AMOUNT_CLASS =
  "text-text-secondary absolute text-[0.625rem] leading-none whitespace-nowrap tabular-nums";

/**
 * One bar per month (US-015, design D3): a native button drawing its bar in
 * SVG, so each bar takes the focus, announces its month and amount, and is
 * chosen with Enter or Space. The bars stand side by side only when the
 * measured width, minus the column of line amounts, gives each at least
 * 28 px; otherwise each month is a full-width row with a horizontal bar, so
 * every bar stays a 24 × 24 px target however long the history grows. The
 * bar lengths share the last reference line (design D9), and they grow only
 * when the motion preference allows it.
 */
export function RevenueBars({
  months,
  chosen,
  onChoose,
}: {
  months: Month[];
  chosen: string | undefined;
  onChoose: (month: string) => void;
}) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const { motion } = useMotionPreference();
  const standing = standingBars(
    width === undefined ? undefined : width - AMOUNT_COLUMN_PX,
    months.length,
  );
  const max = Math.max(0, ...months.map((item) => item.totalCents));
  const ticks = valueTicks(max, standing ? STANDING_LINES : LYING_LINES);
  const top = ticks.at(-1) ?? 0;
  const at = (cents: number) => (top > 0 ? (cents / top) * 100 : 0);
  const bars = months.map((item) => ({
    item,
    selected: item.month === chosen,
    length: at(item.totalCents),
  }));
  const layout = { bars, ticks, at, motion, onChoose };

  return (
    <div ref={ref} className="grid min-w-0 gap-1">
      {standing ? <StandingBars {...layout} /> : <LyingBars {...layout} />}
    </div>
  );
}

/**
 * Bars side by side: the line amounts in a 4rem column on the left, the
 * horizontal lines behind the bars, and the month names under them.
 */
function StandingBars({ bars, ticks, at, motion, onChoose }: LayoutProps) {
  const columns: CSSProperties = {
    gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))`,
  };
  return (
    <div className="grid min-w-0 grid-cols-[4rem_minmax(0,1fr)] gap-y-1">
      {/* The amounts of the lines; each bar already says its own. */}
      <div aria-hidden="true" className="relative mt-0.5 h-40">
        {ticks.map((tick) => (
          <span
            key={tick}
            className={`${AMOUNT_CLASS} right-2 translate-y-1/2`}
            style={{ bottom: `${at(tick)}%` }}
          >
            {shortReais(tick)}
          </span>
        ))}
      </div>
      <div className="relative min-w-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0.5 h-40"
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className={`${LINE_CLASS} inset-x-0 h-px`}
              style={{ bottom: `${at(tick)}%` }}
            />
          ))}
        </div>
        {/* `gap-1` is the 4 px `BAR_GAP_PX` of `standingBars`. */}
        <ol
          aria-label={BARS_NAME}
          className="relative grid min-w-0 items-end gap-1"
          style={columns}
        >
          {bars.map(({ item, selected, length }, index) => (
            <li key={item.month} className="min-w-0">
              <BarButton item={item} selected={selected} onChoose={onChoose}>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 10 100"
                  preserveAspectRatio="none"
                  className={
                    motion
                      ? "animate-barup h-40 w-full origin-bottom"
                      : "h-40 w-full origin-bottom"
                  }
                  style={
                    motion
                      ? { animationDelay: `${index * BAR_STAGGER_MS}ms` }
                      : undefined
                  }
                >
                  <rect
                    x="1"
                    y={100 - length}
                    width="8"
                    height={length}
                    rx="1"
                    className={barFill(selected)}
                  />
                </svg>
              </BarButton>
            </li>
          ))}
        </ol>
      </div>
      {/* Outside the buttons: their names already say the month. */}
      <div
        aria-hidden="true"
        className="col-start-2 grid min-w-0 gap-1"
        style={columns}
      >
        {bars.map(({ item }) => (
          <span
            key={item.month}
            className="text-text-secondary min-w-0 text-center text-[0.625rem] leading-tight break-words"
          >
            {axisLabel(item.month)}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * One full-width row per month: the line amounts in a row above the bar
 * column, and the vertical lines behind it. The last amount ends at the right
 * edge instead of centering on its line, so it never scrolls the page.
 */
function LyingBars({ bars, ticks, at, motion, onChoose }: LayoutProps) {
  const last = ticks.length - 1;
  return (
    <div className="grid min-w-0 gap-1">
      {/* The 4.5rem month column and 0.5rem gap of every row below. */}
      <div
        aria-hidden="true"
        className="grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] gap-2"
      >
        <div className="relative col-start-2 h-3">
          {ticks.map((tick, index) =>
            index === last ? (
              <span key={tick} className={`${AMOUNT_CLASS} top-0 right-0`}>
                {shortReais(tick)}
              </span>
            ) : (
              <span
                key={tick}
                className={`${AMOUNT_CLASS} top-0 -translate-x-1/2`}
                style={{ left: `${at(tick)}%` }}
              >
                {shortReais(tick)}
              </span>
            ),
          )}
        </div>
      </div>
      <div className="relative min-w-0">
        {/* Behind the bar column: past the 4.5rem month and 0.5rem gap. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 left-20"
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className={`${LINE_CLASS} inset-y-0 w-px -translate-x-full`}
              style={{ left: `${at(tick)}%` }}
            />
          ))}
        </div>
        <ol aria-label={BARS_NAME} className="relative grid min-w-0 gap-1">
          {bars.map(({ item, selected, length }) => (
            <li
              key={item.month}
              className="grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2"
            >
              {/* Outside the button: its name already says the month. */}
              <span
                aria-hidden="true"
                className="text-text-secondary text-sm tabular-nums"
              >
                {monthLabel(item.month)}
              </span>
              <BarButton item={item} selected={selected} onChoose={onChoose}>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 10"
                  preserveAspectRatio="none"
                  className={
                    motion
                      ? "animate-grow h-6 w-full origin-left"
                      : "h-6 w-full origin-left"
                  }
                >
                  <rect
                    x="0"
                    y="1"
                    width={length}
                    height="8"
                    rx="1"
                    className={barFill(selected)}
                  />
                </svg>
              </BarButton>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** The native button around a bar: it names the month and its amount. */
function BarButton({
  item,
  selected,
  onChoose,
  children,
}: {
  item: Month;
  selected: boolean;
  onChoose: (month: string) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={barName(item.month, item.totalCents)}
      aria-pressed={selected}
      onClick={() => onChoose(item.month)}
      className="group rounded-control-v2 block w-full min-w-0 py-0.5"
    >
      {children}
    </button>
  );
}

/** The chosen bar glows in the primary color; the others are muted. */
function barFill(selected: boolean): string {
  return selected
    ? "fill-primary drop-shadow-[0_0_6px_var(--color-primary)]"
    : "fill-bar-muted group-hover:fill-text";
}
