import { MobileActionBar } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";

import type { OrderDetail } from "../types/order";

/** Total and available limit fixed in the footer below 1024 px (US-005). */
export function OrderSummaryBar({ order }: { order: OrderDetail }) {
  return (
    <MobileActionBar fixed label="Resumo do pedido">
      <dl className="flex w-full flex-wrap justify-between gap-x-4 gap-y-1 text-sm tabular-nums">
        <div>
          <dt className="text-text-secondary">Total do pedido</dt>
          <dd
            className={`font-semibold ${order.excessCents > 0 ? "text-error" : ""}`}
          >
            {reais(order.totalCents)}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-text-secondary">Limite disponível</dt>
          <dd className="font-semibold">{reais(order.availableLimitCents)}</dd>
        </div>
      </dl>
    </MobileActionBar>
  );
}
