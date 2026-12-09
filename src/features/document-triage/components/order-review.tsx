import { useId, useState } from "react";

import {
  Alert,
  Button,
  Input,
  StatusBadge,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { reais } from "@/shared/lib/brl";

import { useOrderReview } from "../hooks/use-order-review";
import { confirmationOf, itemAlertsOf } from "../lib/order-review";
import { triageErrorMessage } from "../lib/triage-messages";
import { useConfirmOrder } from "../queries/document-queries";
import type { OrderProposal } from "../types/document";
import { sectionTitle } from "./triage-styles";
import { SourceExcerpt } from "./triage-details";

/**
 * Editable, or read-only because the customer is in another portfolio (RN-08)
 * or the document was already confirmed (design D10).
 */
export type OrderReviewMode = "edit" | "outside-portfolio" | "confirmed";

const OUTSIDE_PORTFOLIO =
  "Cliente de outra carteira: você não pode montar este pedido";

/**
 * The seller reviews the proposed items, corrects codes and quantities,
 * removes lines, and confirms (F19, US-019). Corrections stay on the screen
 * until confirmation (RN-10).
 */
export function OrderReview({
  sessionKey,
  documentId,
  proposal,
  mode,
  canConfirm,
  onOrderOpened,
}: {
  sessionKey: string;
  documentId: number;
  proposal: OrderProposal;
  mode: OrderReviewMode;
  /** Only an order document with a customer can be confirmed. */
  canConfirm: boolean;
  onOrderOpened: (orderId: number) => void;
}) {
  const client = useApiClient();
  const confirm = useConfirmOrder(client, sessionKey, documentId);
  const [items, dispatch] = useOrderReview(proposal);
  const [attempted, setAttempted] = useState(false);
  const titleId = useId();
  const alertsTitleId = useId();
  const noticeId = useId();
  const editable = mode === "edit";

  const confirmation = confirmationOf(items);
  const shown = attempted && !confirmation.ok ? confirmation : undefined;
  const problemOf = (index: number) =>
    shown?.reason === "items"
      ? shown.problems.find((problem) => problem.index === index)
      : undefined;

  function submit() {
    setAttempted(true);
    if (!confirmation.ok) return;
    confirm.mutate(confirmation.body, {
      onSuccess: ({ order }) => onOrderOpened(order.id),
    });
  }

  return (
    <section aria-labelledby={titleId} className="grid gap-4">
      <h3 id={titleId} className={sectionTitle}>
        Itens propostos
      </h3>
      {proposal.alerts.length > 0 && (
        <section aria-labelledby={alertsTitleId} className="grid gap-2">
          <h4 id={alertsTitleId} className="font-semibold">
            Alertas
          </h4>
          <ul className="grid gap-2">
            {proposal.alerts.map((alert, index) => (
              <li key={index}>
                <Alert tone="warning">{alert.message}</Alert>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="grid gap-3">
        {proposal.items.map((item, index) => {
          const review = items[index];
          const problem = problemOf(index);
          return (
            <fieldset
              key={index}
              className={`rounded-control-v2 grid min-w-0 gap-3 border p-3 ${item.needsReview && !review.removed ? "border-warning" : "border-hairline"}`}
            >
              <legend className="px-1 font-semibold wrap-anywhere">
                {item.description}
              </legend>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span>{item.unit}</span>
                {item.printedPriceCents !== null && (
                  <span className="text-text-secondary">
                    Preço impresso {reais(item.printedPriceCents)}
                  </span>
                )}
                {item.needsReview && (
                  <StatusBadge label="Revisar" tone="warning" />
                )}
              </div>
              {item.needsReview && item.reviewReason && (
                <p className="text-sm">{item.reviewReason}</p>
              )}
              <SourceExcerpt source={item.source} />
              {itemAlertsOf(proposal, item.productCode).map((message) => (
                <Alert key={message} tone="warning">
                  {message}
                </Alert>
              ))}
              {!editable ? (
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div className="grid gap-1">
                    <dt className="text-text-secondary text-sm">
                      Código do produto
                    </dt>
                    <dd className="font-semibold">
                      {item.productCode ?? "Não encontrado"}
                    </dd>
                  </div>
                  <div className="grid gap-1">
                    <dt className="text-text-secondary text-sm">Quantidade</dt>
                    <dd className="font-semibold">
                      {item.quantity ?? "Não encontrada"}
                    </dd>
                  </div>
                </dl>
              ) : review.removed ? (
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge label="Removido" />
                  <Button
                    variant="secondary"
                    onClick={() => dispatch({ type: "restore", index })}
                  >
                    Desfazer
                  </Button>
                </div>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Código do produto"
                      value={review.productCode}
                      onChange={(productCode) =>
                        dispatch({ type: "edit", index, productCode })
                      }
                      maxLength={40}
                      error={
                        problem?.missingProductCode
                          ? "Falta o código do produto."
                          : undefined
                      }
                    />
                    <Input
                      label="Quantidade"
                      value={review.quantity}
                      inputMode="numeric"
                      onChange={(quantity) =>
                        dispatch({ type: "edit", index, quantity })
                      }
                      error={
                        problem?.missingQuantity
                          ? "Falta a quantidade."
                          : undefined
                      }
                    />
                  </div>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={() => dispatch({ type: "remove", index })}
                    >
                      Remover item
                    </Button>
                  </div>
                </>
              )}
            </fieldset>
          );
        })}
      </div>
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="text-text-secondary text-sm">Total proposto</span>
        <span className="font-semibold">{reais(proposal.totalCents)}</span>
      </p>
      {shown?.reason === "items" && (
        <Alert>Confira os itens antes de abrir o pedido.</Alert>
      )}
      {shown?.reason === "all-removed" && (
        <Alert>Mantenha ao menos um item para abrir o pedido.</Alert>
      )}
      {confirm.isError && (
        <Alert>{triageErrorMessage("confirm-order", confirm.error)}</Alert>
      )}
      {mode === "outside-portfolio" && (
        <Alert tone="warning">
          <span id={noticeId}>{OUTSIDE_PORTFOLIO}</span>
        </Alert>
      )}
      {canConfirm && mode !== "confirmed" && (
        <div>
          <Button
            busy={confirm.isPending}
            disabled={!editable}
            describedBy={editable ? undefined : noticeId}
            onClick={submit}
          >
            Confirmar e abrir o pedido
          </Button>
        </div>
      )}
    </section>
  );
}
