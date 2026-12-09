import { FileUp, Plus, Wallet } from "lucide-react";
import { useId } from "react";

import { CreditProgress } from "@/shared/components/credit-progress";
import { Button } from "@/shared/components/workspace-controls";
import { Card } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";

import type { CustomerRecord } from "./customer-record";

export function CustomerFinance({
  credit,
  orderRestriction,
  onOrder,
  onTriage,
}: {
  credit: CustomerRecord["credit"];
  orderRestriction?: string;
  onOrder: () => void;
  onTriage: () => void;
}) {
  const reasonId = useId();
  const lines = [
    ["Limite de crédito", credit.limitCents],
    ["Em aberto", credit.outstandingCents],
    ["Vencido", credit.overdueCents],
    ["Disponível", credit.availableCents],
  ] as const;

  return (
    <div className="grid min-w-0 content-start gap-4">
      <Card>
        <div className="flex items-center gap-2.5">
          <Wallet aria-hidden="true" className="text-primary size-5 shrink-0" />
          <h2 className="font-heading text-lg font-semibold">
            Limite disponível
          </h2>
        </div>
        <p className="text-primary mt-4 font-sans text-3xl leading-tight font-extrabold tracking-tight wrap-anywhere tabular-nums xl:text-4xl">
          {credit.availableCents === null
            ? "Indisponível"
            : reais(credit.availableCents)}
        </p>
        {credit.utilization !== null && (
          <CreditProgress percent={credit.utilization} className="mt-5 h-2" />
        )}
        <dl className="divide-divider border-divider mt-5 divide-y border-t text-sm">
          {lines.map(([label, value]) => (
            <div
              key={label}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 last:pb-0"
            >
              <dt
                className={
                  label === "Disponível"
                    ? "font-semibold"
                    : "text-text-secondary"
                }
              >
                {label}
              </dt>
              <dd className="text-right font-semibold wrap-anywhere tabular-nums">
                {value === null ? "Indisponível" : reais(value)}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
      <div className="grid min-w-0 gap-2.5">
        <Button
          onClick={onOrder}
          disabled={Boolean(orderRestriction)}
          describedBy={orderRestriction ? reasonId : undefined}
        >
          <Plus aria-hidden="true" className="size-5 shrink-0" />
          Novo pedido
        </Button>
        {orderRestriction && (
          <p id={reasonId} className="text-warning text-sm">
            {orderRestriction}
          </p>
        )}
        <Button variant="secondary" onClick={onTriage}>
          <FileUp aria-hidden="true" className="size-5 shrink-0" />
          Subir documento na triagem
        </Button>
      </div>
    </div>
  );
}
