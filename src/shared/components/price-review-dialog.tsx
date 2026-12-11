import { Button, Modal } from "@/shared/components/workspace-controls";
import { reais } from "@/shared/lib/brl";

import type { SubmissionOutcome } from "@/shared/lib/order-submission/submission-outcome";

/**
 * The price review of RN-12: nothing is sent again until Confirmar. Shared by
 * the seller's send (F07) and the finance approval (F08).
 */
export function PriceReviewDialog({
  outcome,
  describe,
  busy,
  onConfirm,
  onClose,
}: {
  outcome: Extract<SubmissionOutcome, { kind: "price-changed" }>;
  /** The product description for a code; the code is shown when unknown. */
  describe: (productCode: string) => string | undefined;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const description = (code: string) => describe(code) ?? code;

  return (
    <Modal title="Preços atualizados no ERP" onClose={onClose}>
      <div className="grid min-w-0 gap-3">
        <p>Confira os preços novos antes de enviar o pedido.</p>
        <ul className="grid gap-2">
          {outcome.changes.map((change) => (
            <li key={change.productCode} className="grid min-w-0 gap-0.5">
              <span className="font-semibold wrap-anywhere">
                {`${description(change.productCode)} · ${change.productCode}`}
              </span>
              <span className="tabular-nums">
                {`De ${reais(change.oldUnitPriceCents)} para ${reais(change.newUnitPriceCents)}`}
              </span>
            </li>
          ))}
        </ul>
        <p className="font-semibold tabular-nums">
          {`Novo total: ${reais(outcome.totalCents)}`}
        </p>
        <Button busy={busy} onClick={onConfirm}>
          Confirmar
        </Button>
      </div>
    </Modal>
  );
}
