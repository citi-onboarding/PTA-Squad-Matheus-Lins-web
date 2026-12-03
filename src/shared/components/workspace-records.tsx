import { Wallet } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { reais } from "@/shared/lib/brl";

import { CreditProgress } from "./credit-progress";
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
        className="rounded-card border-control-border bg-surface hover:bg-surface-interactive min-h-11 border p-4 text-left transition-colors"
      >
        {children}
      </button>
    );
  }

  return (
    <section className="rounded-card border-divider bg-surface min-w-0 border p-4 sm:p-5">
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
              className="rounded-control border-divider bg-canvas-secondary border p-3"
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
          <h2 className="font-heading text-section-title flex items-center gap-2.5">
            <Wallet
              aria-hidden="true"
              className="text-text-accent size-5 shrink-0"
            />
            Limite de crédito
          </h2>
          <dl className="mt-4 grid gap-2">
            <div>
              <dt className="text-text-secondary text-sm">Crédito utilizado</dt>
              <dd className="font-heading text-page-title-mobile md:text-page-title font-bold tracking-tight wrap-anywhere tabular-nums">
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
      className="border-divider bg-canvas fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      {children}
    </section>
  );
}
