import { Wallet } from "lucide-react";
import { useId } from "react";

import { CreditProgress } from "@/shared/components/credit-progress";
import { Card } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";

import { usagePercent } from "../lib/order-view";
import type { OrderDetail } from "../types/order";

/** Available limit, total, and what is left, from the order (RN-01, US-006). */
export function OrderLimitBox({ order }: { order: OrderDetail }) {
  const titleId = useId();
  const after = order.availableLimitCents - order.totalCents;
  const usage = usagePercent(order);
  const lines = [
    ["Limite disponível", order.availableLimitCents],
    ["Total do pedido", order.totalCents],
    ["Disponível após o pedido", after],
  ] as const;

  return (
    <Card>
      <section aria-labelledby={titleId}>
        <div className="flex items-center gap-2.5">
          <Wallet aria-hidden="true" className="text-primary size-5 shrink-0" />
          <h2 id={titleId} className="font-heading text-lg font-semibold">
            Limite do pedido
          </h2>
        </div>
        <dl className="divide-divider mt-4 divide-y text-sm">
          {lines.map(([label, value]) => (
            <div
              key={label}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 first:pt-0"
            >
              <dt className="text-text-secondary">{label}</dt>
              <dd
                className={`text-right font-semibold wrap-anywhere tabular-nums ${value < 0 ? "text-error" : ""}`}
              >
                {reais(value)}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-text-secondary mt-3 mb-2 text-sm font-semibold tabular-nums">
          {order.availableLimitCents <= 0
            ? "Sem limite disponível"
            : `${usage}% do limite disponível usado pelo pedido`}
        </p>
        {/* CreditProgress caps the bar at 100; the text keeps the real value. */}
        <CreditProgress percent={usage} className="h-2" />
      </section>
    </Card>
  );
}
