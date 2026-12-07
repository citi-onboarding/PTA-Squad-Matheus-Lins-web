import { Plus, Wallet } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router-dom";

import { CreditProgress } from "@/shared/components/credit-progress";
import { buttonClassName } from "@/shared/components/button-styles";
import { Alert, Button } from "@/shared/components/workspace-controls";
import { Card } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";

import { creditUsagePercent, orderRestriction } from "../lib/customer-view";
import type { CustomerDetail } from "../types/customer";

/** Available limit, its equation, usage bar, and Novo pedido (RN-01, RN-02). */
export function CustomerCreditBox({
  customer,
  canOrder,
}: {
  customer: CustomerDetail;
  /** Finance does not create orders, so it sees no Novo pedido (PRD 4.2). */
  canOrder: boolean;
}) {
  const titleId = useId();
  const reasonId = useId();
  const restriction = orderRestriction(customer.status);
  const usage = creditUsagePercent(customer);
  const lines = [
    ["Limite de crédito", customer.creditLimitCents],
    ["Em aberto", customer.openAmountCents],
    ["Vencido", customer.overdueAmountCents],
    ["Disponível", customer.availableLimitCents],
  ] as const;

  return (
    <div className="grid min-w-0 content-start gap-4">
      <Card>
        <section aria-labelledby={titleId}>
          <div className="flex items-center gap-2.5">
            <Wallet
              aria-hidden="true"
              className="text-primary size-5 shrink-0"
            />
            <h2 id={titleId} className="font-heading text-lg font-semibold">
              Limite disponível
            </h2>
          </div>
          <p
            className={`mt-4 font-sans text-3xl leading-tight font-extrabold tracking-tight wrap-anywhere tabular-nums ${customer.availableLimitCents < 0 ? "text-error" : "text-primary"}`}
          >
            {reais(customer.availableLimitCents)}
          </p>
          {customer.availableLimitCents < 0 && (
            <div className="mt-3">
              <Alert>Cliente acima do limite</Alert>
            </div>
          )}
          <p className="text-text-secondary mt-3 text-sm">
            Limite − em aberto − vencido = disponível
          </p>
          <p className="text-text-secondary mt-4 mb-2 text-sm font-semibold tabular-nums">
            {usage === null
              ? "Sem limite de crédito"
              : `${usage}% do limite utilizado`}
          </p>
          {/* CreditProgress caps the bar at 100; the text keeps the real value. */}
          <CreditProgress percent={usage ?? 100} className="h-2" />
          <dl className="divide-divider border-divider mt-5 divide-y border-t text-sm">
            {lines.map(([label, value]) => (
              <div
                key={label}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 last:pb-0"
              >
                <dt className="text-text-secondary">{label}</dt>
                <dd className="text-right font-semibold wrap-anywhere tabular-nums">
                  {reais(value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </Card>
      {!canOrder ? null : restriction ? (
        <div className="grid min-w-0 gap-2">
          <Button disabled describedBy={reasonId}>
            <Plus aria-hidden="true" className="size-5 shrink-0" />
            Novo pedido
          </Button>
          <p id={reasonId} className="text-warning text-sm">
            {restriction}
          </p>
        </div>
      ) : (
        <Link
          to={`/pedidos/novo?cliente=${encodeURIComponent(customer.code)}`}
          className={buttonClassName("primary")}
        >
          <Plus aria-hidden="true" className="size-5 shrink-0" />
          Novo pedido
        </Link>
      )}
    </div>
  );
}
