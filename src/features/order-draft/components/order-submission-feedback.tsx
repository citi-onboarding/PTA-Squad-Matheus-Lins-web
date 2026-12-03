import { Alert, Button } from "@/shared/components/workspace-controls";
import { reais } from "@/shared/lib/brl";

import type { OrderSubmission } from "../hooks/use-order-submission";
import {
  STUCK_WARNING,
  SUBMIT_ERROR_MESSAGE,
} from "../lib/submission-messages";
import type { OrderItem } from "../types/order";
import { PriceReview } from "./order-price-review";

/** The outcome of a submission that kept the order on the builder. */
export function OrderSubmissionFeedback({
  submission,
  items,
  customerStatus,
}: {
  submission: OrderSubmission;
  items: OrderItem[];
  /** The customer status label, such as "Bloqueado". */
  customerStatus: string | undefined;
}) {
  const { outcome } = submission;
  if (!outcome) return null;
  if (outcome.kind === "price-changed")
    return (
      <PriceReview
        outcome={outcome}
        items={items}
        busy={submission.sending}
        onConfirm={() => submission.confirmPrices(outcome.priceReviewId)}
        onClose={submission.dismiss}
      />
    );
  if (outcome.kind === "credit")
    return (
      <Alert>
        <span className="block font-semibold">
          {`Passou ${reais(outcome.excessCents)} do limite disponível`}
        </span>
        <span className="mt-1 block">
          {`Limite disponível: ${reais(outcome.availableLimitCents)} · Total do pedido: ${reais(outcome.totalCents)}`}
        </span>
      </Alert>
    );
  if (outcome.kind === "customer-inactive")
    return (
      <Alert>
        <span className="block font-semibold">
          {customerStatus
            ? `Cliente ${customerStatus}: o pedido não foi enviado.`
            : "Cliente não ativo: o pedido não foi enviado."}
        </span>
        <span className="mt-1 block">{outcome.detail}</span>
      </Alert>
    );
  if (outcome.kind === "erp-unavailable")
    return (
      <Alert>
        O ERP não conseguiu conferir o pedido agora. Tente enviar de novo em
        alguns minutos.
      </Alert>
    );
  if (outcome.kind === "forbidden")
    return <Alert>Você não tem mais acesso a este cliente.</Alert>;
  if (outcome.kind === "invalid-product")
    return (
      <Alert>
        Um produto do pedido não está mais disponível no ERP. Ajuste os itens e
        envie de novo.
      </Alert>
    );
  if (outcome.kind === "refused") return <Alert>{outcome.detail}</Alert>;
  if (outcome.kind === "error")
    return (
      <div className="grid min-w-0 justify-items-start gap-2">
        <Alert>{SUBMIT_ERROR_MESSAGE}</Alert>
        {submission.stuck && <Alert tone="warning">{STUCK_WARNING}</Alert>}
        <Button busy={submission.sending} onClick={submission.retry}>
          Tentar de novo
        </Button>
      </div>
    );
  return null;
}
