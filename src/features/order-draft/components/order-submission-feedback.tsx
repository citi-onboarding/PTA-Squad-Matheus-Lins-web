import { PriceReviewDialog } from "@/shared/components/price-review-dialog";
import { Alert, Button } from "@/shared/components/workspace-controls";
import { reais } from "@/shared/lib/brl";

import type { OrderSubmission } from "../hooks/use-order-submission";
import {
  STUCK_WARNING,
  SUBMIT_ERROR_MESSAGE,
} from "../lib/submission-messages";
import type { OrderItem } from "../types/order";

/** Fixed texts for rejections whose API text is not Portuguese (design decision 7). */
const REJECTIONS = {
  "invalid-product":
    "Um produto do pedido não está mais disponível no ERP. Ajuste os itens e envie de novo.",
  "invalid-items":
    "O pedido precisa ter itens válidos e sem repetição. Ajuste os itens e envie de novo.",
  "invalid-amount":
    "O valor do pedido passou do máximo aceito. Ajuste os itens e envie de novo.",
  rejected: "O pedido não foi aceito. Ajuste os itens e envie de novo.",
} as const;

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
      <PriceReviewDialog
        outcome={outcome}
        describe={(code) =>
          items.find((item) => item.productCode === code)?.description
        }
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
        {`Cliente ${customerStatus ?? "não ativo"}: o pedido não foi enviado. O ERP só aceita pedidos de clientes ativos.`}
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
  if (outcome.kind in REJECTIONS)
    return <Alert>{REJECTIONS[outcome.kind as keyof typeof REJECTIONS]}</Alert>;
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
