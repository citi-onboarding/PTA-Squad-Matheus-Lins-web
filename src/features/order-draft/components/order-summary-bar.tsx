import { CreditProgress } from "@/shared/components/credit-progress";
import { MobileActionBar } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";

import { usagePercent } from "../lib/order-view";
import type { OrderDetail } from "../types/order";

/**
 * The limit summary fixed in the footer below 1024 px (US-005, US-006): the
 * available limit, the total, the available after the order, and the usage bar,
 * so the block stays visible while the seller edits lines further down.
 */
export function OrderSummaryBar({ order }: { order: OrderDetail }) {
  const after = order.availableLimitCents - order.totalCents;
  const lines = [
    ["Limite disponível", order.availableLimitCents],
    ["Total do pedido", order.totalCents],
    ["Disponível após o pedido", after],
  ] as const;

  return (
    <MobileActionBar fixed label="Resumo do pedido">
      <div className="grid w-full gap-2">
        <dl className="grid grid-cols-3 gap-x-3 text-sm tabular-nums">
          {lines.map(([label, value]) => (
            <div key={label} className="grid min-w-0 content-start gap-0.5">
              <dt className="text-text-secondary text-xs leading-tight">
                {label}
              </dt>
              <dd
                className={`font-semibold wrap-anywhere ${value < 0 ? "text-error" : ""}`}
              >
                {reais(value)}
              </dd>
            </div>
          ))}
        </dl>
        {/* CreditProgress caps the bar at 100; the box shows the real share. */}
        <CreditProgress percent={usagePercent(order)} className="h-1.5" />
      </div>
    </MobileActionBar>
  );
}
