import { Alert } from "@/shared/components/workspace-controls";
import { reais } from "@/shared/lib/brl";

/** The limit block of US-006 (RN-03): shown only while the order is over the limit. */
export function OrderLimitBlock({ excessCents }: { excessCents: number }) {
  if (excessCents <= 0) return null;

  return (
    <Alert tone="warning">
      <span className="font-semibold">
        {`Passou ${reais(excessCents)} do limite disponível`}
      </span>
      <span className="mt-1 block">
        Envio indisponível: o total passou do limite disponível.
      </span>
    </Alert>
  );
}
