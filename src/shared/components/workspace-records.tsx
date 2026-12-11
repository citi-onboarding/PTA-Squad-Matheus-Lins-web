import { Wallet } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { reais } from "@/shared/lib/brl";

import { CreditProgress } from "./credit-progress";
import { glass, recordStyles } from "./record-styles";
import { Button, StatusBadge } from "./workspace-controls";

export type Row = { name: string; cents: number };
export type Credit = { limitCents: number; usedCents: number; percent: number };
export type Entry = { label: string; timestamp: string };

export function Card({
  children,
  onActivate,
}: {
  children: ReactNode;
  onActivate?: () => void;
}) {
  if (onActivate) {
    return (
      <button
        type="button"
        onClick={onActivate}
        className={`rounded-card-v2 border-control-border hover:border-primary/35 duration-hover ease-standard shadow-card min-h-11 border px-4.5 py-4 text-left transition-colors ${glass}`}
      >
        {children}
      </button>
    );
  }

  return (
    <section
      className={`rounded-card-v2 border-hairline shadow-card min-w-0 border px-4.5 py-4 sm:p-5 ${glass}`}
    >
      {children}
    </section>
  );
}

export function ResponsiveTable({
  rows,
  width,
  onOpen,
}: {
  rows: Row[];
  width?: number;
  onOpen?: () => void;
}) {
  const action = onOpen && <Button onClick={onOpen}>Abrir registro</Button>;
  return (
    <>
      {(width === undefined || width > 390) && (
        <table
          className={width === undefined ? "hidden w-full md:table" : "w-full"}
        >
          <thead>
            <tr>
              <th
                scope="col"
                className="text-text-secondary text-left text-sm font-medium"
              >
                Registro
              </th>
              <th
                scope="col"
                className="text-text-secondary text-right text-sm font-medium"
              >
                Valor
              </th>
              {onOpen && <th scope="col">Ações</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ name, cents }) => (
              <tr key={name} className="border-divider border-t">
                <td className="py-3 break-words">{name}</td>
                <td className="text-right font-semibold tabular-nums">
                  {reais(cents)}
                </td>
                {onOpen && <td className="pl-3">{action}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {(width === undefined || width <= 390) && (
        <ul
          className={
            width === undefined ? "grid gap-3 md:hidden" : "grid gap-3"
          }
        >
          {rows.map(({ name, cents }) => (
            <li
              key={name}
              className={`rounded-card-compact border-hairline border p-3 ${glass}`}
            >
              <dl>
                <dt className="text-text-secondary text-sm">Registro</dt>
                <dd className="break-words">{name}</dd>
                <dt className="text-text-secondary text-sm">Valor</dt>
                <dd className="tabular-nums">{reais(cents)}</dd>
              </dl>
              {action}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function CreditLimitCard({ credit }: { credit: Credit }) {
  return (
    <Card>
      <div className="grid min-w-0 gap-5 p-1 sm:p-2 md:grid-cols-[minmax(0,1fr)_minmax(0,0.88fr)] md:items-center md:gap-8">
        <div className="min-w-0">
          <h2 className="font-display text-section-title-v2 flex items-center gap-2.5">
            <Wallet
              aria-hidden="true"
              className="text-text-accent size-5 shrink-0"
            />
            Limite de crédito
          </h2>
          <dl className="mt-4 grid gap-2">
            <div>
              <dt className="text-text-secondary text-sm">Crédito utilizado</dt>
              <dd className="text-page-title-mobile md:text-page-title font-sans font-extrabold tracking-tight wrap-anywhere tabular-nums">
                {reais(credit.usedCents)}
              </dd>
            </div>
            <div className="text-text-secondary flex flex-wrap gap-x-2 text-sm">
              <dt>Limite</dt>
              <dd className="text-text font-semibold wrap-anywhere tabular-nums">
                {reais(credit.limitCents)}
              </dd>
            </div>
          </dl>
        </div>
        <div className="border-divider min-w-0 border-t pt-3 md:border-s md:border-t-0 md:ps-6 md:pt-0">
          <p className="text-text-secondary mb-2 text-sm font-semibold tabular-nums">
            {credit.percent}% utilizado
          </p>
          <CreditProgress percent={credit.percent} className="h-2.5" />
        </div>
      </div>
    </Card>
  );
}

export function Timeline({ entries }: { entries: Entry[] }) {
  return (
    <ol className="divide-divider grid divide-y">
      {entries.map(({ label, timestamp }) => (
        <li
          key={label + timestamp}
          className="flex flex-wrap items-center justify-between gap-3 py-2.5"
        >
          <StatusBadge label={label} />
          <span className="text-text-secondary">{timestamp}</span>
        </li>
      ))}
    </ol>
  );
}

export function MobileActionBar({
  children,
  fixed = false,
  label,
}: {
  children: ReactNode;
  /**
   * Fixed at the bottom of the screen below 1024 px, where the page has no side
   * column (DESIGN.md: fixed only where specified). The page reserves bottom
   * padding so the bar never covers content, and the bar sets the page's
   * scroll padding to its height so it never covers the focus.
   */
  fixed?: boolean;
  /** Names the bar as a region, for a fixed summary. */
  label?: string;
}) {
  if (fixed) return <FixedActionBar label={label}>{children}</FixedActionBar>;

  return (
    <div className="border-divider flex flex-wrap items-center justify-end gap-3 border-t pt-4">
      {children}
    </div>
  );
}

function FixedActionBar({
  children,
  label,
}: {
  children: ReactNode;
  label?: string;
}) {
  const bar = useRef<HTMLElement>(null);
  // Keyboard focus scrolls a control above the bar, not behind it (DESIGN.md:
  // "avoid covering focus"). Hidden from 1024 px, the bar measures 0.
  useEffect(() => {
    const root = document.documentElement;
    const reserve = () => {
      root.style.scrollPaddingBottom = `calc(${bar.current?.offsetHeight ?? 0}px + 0.5rem)`;
    };
    reserve();
    window.addEventListener("resize", reserve);
    return () => {
      window.removeEventListener("resize", reserve);
      root.style.scrollPaddingBottom = "";
    };
  }, []);

  return (
    <section
      ref={bar}
      aria-label={label}
      className="border-primary/30 bg-glass-strong backdrop-blur-chrome fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      {children}
    </section>
  );
}

/** One column of a `DataTable`: its header and how a row fills its cell. */
export type DataColumn<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Right-aligned with tabular numbers (amounts, counts). */
  numeric?: boolean;
  /** Let interactive or dense content fill the card, keeping its label accessible. */
  fullWidthOnCards?: boolean;
};

/** Where a `DataTable` turns from cards into a table: 768 to 1536 px. */
const tableBreakpoints = {
  md: {
    frame: "hidden md:block",
    table: "hidden w-full md:table",
    cards: "grid gap-3 md:hidden",
  },
  lg: {
    frame: "hidden lg:block",
    table: "hidden w-full lg:table",
    cards: "grid gap-3 lg:hidden",
  },
  xl: {
    frame: "hidden xl:block",
    table: "hidden w-full xl:table",
    cards: "grid gap-3 xl:hidden",
  },
  "2xl": {
    frame: "hidden 2xl:block",
    table: "hidden w-full 2xl:table",
    cards: "grid gap-3 2xl:hidden",
  },
};

/**
 * Responsive table/list (DESIGN.md): a semantic table from 768 px, from
 * 1024 px for tables too wide for a tablet, or from 1280 px for tables too
 * wide for 1024 px beside the portal menu; labelled cards below, keeping
 * every field and the row action.
 */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  rowAction,
  tableFrom = "md",
  layout,
}: {
  caption: string;
  columns: DataColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  rowAction?: (row: T) => ReactNode;
  /** The width from which the table replaces the cards. */
  tableFrom?: keyof typeof tableBreakpoints;
  /** Render one layout when rows contain editable controls. */
  layout?: "table" | "cards";
}) {
  const breakpoint = tableBreakpoints[tableFrom];
  const align = (numeric?: boolean) =>
    numeric ? "text-right tabular-nums" : "text-left";
  return (
    <>
      {layout !== "cards" && (
        <div
          className={`${recordStyles.frame} ${layout ? "" : breakpoint.frame}`}
        >
          <table className={layout ? "w-full" : breakpoint.table}>
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className={`${recordStyles.headerCell} ${align(column.numeric)}`}
                  >
                    {column.header}
                  </th>
                ))}
                {rowAction && (
                  // A real cell, so the header band and its rule reach the edge.
                  <th scope="col" className={recordStyles.headerCell}>
                    <span className="sr-only">Ações</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                // A row action that is a link may cover the row (after:inset-0)
                // so the whole row opens the record (DESIGN.md).
                <tr key={rowKey(row)} className={recordStyles.row}>
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`px-3 py-3 align-top break-words ${align(column.numeric)}`}
                    >
                      {layout ? (
                        column.cell(row)
                      ) : (
                        <span className={align(column.numeric)}>
                          {column.cell(row)}
                        </span>
                      )}
                    </td>
                  ))}
                  {rowAction && (
                    <td className="px-2 py-1.5 text-right align-top">
                      {rowAction(row)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {layout !== "table" && (
        <ul
          aria-label={caption}
          className={layout ? "grid gap-3" : breakpoint.cards}
        >
          {rows.map((row) => (
            <li key={rowKey(row)} className={recordStyles.card}>
              <dl className="grid grid-cols-[40%_minmax(0,1fr)] gap-x-3 gap-y-1">
                {columns.map((column) => (
                  <div key={column.key} className="contents">
                    <dt
                      className={
                        column.fullWidthOnCards
                          ? "sr-only"
                          : "text-text-secondary text-sm"
                      }
                    >
                      {column.header}
                    </dt>
                    <dd
                      className={`min-w-0 break-words ${column.numeric ? "tabular-nums" : ""} ${column.fullWidthOnCards ? "col-span-full" : ""}`}
                    >
                      {column.cell(row)}
                    </dd>
                  </div>
                ))}
              </dl>
              {rowAction?.(row)}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** One status change in a `StatusTimeline`. */
export type TimelineEntry = {
  key: string;
  title: string;
  timestamp: string;
  actor: string;
  note?: string | null;
};

/**
 * Status timeline (DESIGN.md): chronological changes with explicit labels,
 * timestamps, who changed them, and notes; never color alone.
 */
export function StatusTimeline({
  label,
  entries,
}: {
  label: string;
  entries: TimelineEntry[];
}) {
  return (
    <ol aria-label={label} className="grid">
      {entries.map(({ key, title, timestamp, actor, note }, index) => (
        <li
          key={key}
          className="relative grid min-w-0 grid-cols-[12px_minmax(0,1fr)] gap-x-3 gap-y-1 pb-4 last:pb-0"
        >
          <span
            aria-hidden="true"
            className={`rounded-pill relative z-1 mt-1.5 size-3 ${index === entries.length - 1 ? "bg-primary shadow-glow-dot" : "border-control-border border-2 bg-transparent"}`}
          />
          {index < entries.length - 1 && (
            <span
              aria-hidden="true"
              className="bg-control-border/45 absolute start-1.25 top-4 bottom-0 w-0.5"
            />
          )}
          <p className="col-start-2 row-start-1 font-semibold break-words">
            {title}
          </p>
          <p className="text-text-secondary col-start-2 flex flex-wrap gap-x-2 text-sm">
            <span className="tabular-nums">{timestamp}</span>
            <span>por {actor}</span>
          </p>
          {note && <p className="col-start-2 text-sm break-words">{note}</p>}
        </li>
      ))}
    </ol>
  );
}
