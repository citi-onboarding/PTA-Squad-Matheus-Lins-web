import { glass } from "@/shared/components/record-styles";
import { reais } from "@/shared/lib/brl";

import {
  signedPercent,
  signedReais,
  variationTone,
} from "../lib/dashboard-view";
import type { WeeklyRevenue } from "../types/dashboard";

const toneText = {
  success: "text-success",
  error: "text-error",
  neutral: "text-text",
};

/**
 * The week's revenue and its comparison as KPI tiles (DESIGN.md "KPI tile"):
 * "Faturamento da semana" is the one hero tile (design D3).
 */
export function KpiTiles({ revenue }: { revenue: WeeklyRevenue }) {
  const tone = toneText[variationTone(revenue.variationCents)];
  return (
    <dl className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Tile
        hero
        label="Faturamento da semana"
        value={reais(revenue.totalCents)}
      />
      <Tile label="Semana anterior" value={reais(revenue.previousTotalCents)} />
      <Tile
        label="Diferença"
        value={signedReais(revenue.variationCents)}
        valueClass={tone}
      />
      <Tile
        label="Variação"
        value={signedPercent(revenue.variationPercent)}
        valueClass={tone}
        note={revenue.variationPercent === null}
      />
    </dl>
  );
}

function Tile({
  label,
  value,
  hero = false,
  valueClass = "text-text",
  note = false,
}: {
  label: string;
  value: string;
  hero?: boolean;
  valueClass?: string;
  /** A sentence instead of a number: body size, so it stays on one line. */
  note?: boolean;
}) {
  return (
    <div
      className={`rounded-card-v2 shadow-card grid min-w-0 gap-1 border px-4.5 py-4 ${hero ? "border-primary" : `border-hairline ${glass}`}`}
      style={
        hero
          ? {
              backgroundImage:
                "var(--gradient-hero-kpi), var(--gradient-glass)",
            }
          : undefined
      }
    >
      <dt className="text-text-secondary text-sm font-semibold">{label}</dt>
      <dd
        className={
          note
            ? "text-text-secondary text-base font-semibold"
            : `text-kpi-value font-sans font-extrabold tracking-tight wrap-anywhere tabular-nums ${hero ? "text-primary [text-shadow:var(--text-shadow-glow-value)]" : valueClass}`
        }
      >
        {value}
      </dd>
    </div>
  );
}
