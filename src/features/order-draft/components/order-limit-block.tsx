import type { ReactNode } from "react";

import { Alert } from "@/shared/components/workspace-controls";
import { reais } from "@/shared/lib/brl";

/** The limit block of US-006 (RN-03): shown only while the order is over the limit. */
export function OrderLimitBlock({
  excessCents,
  action,
}: {
  excessCents: number;
  /** What the block offers instead of the send: the forward to finance (F08). */
  action?: ReactNode;
}) {
  if (excessCents <= 0) return null;

  return (
    <Alert tone="warning">
      <span className="font-semibold">
        {`Passou ${reais(excessCents)} do limite disponível`}
      </span>
      <span className="mt-1 block">
        Envio indisponível: o total passou do limite disponível.
      </span>
      {action && <span className="mt-3 block">{action}</span>}
    </Alert>
  );
}
