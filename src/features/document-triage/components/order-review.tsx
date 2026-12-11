import { useId, useState } from "react";
import { Link } from "react-router-dom";

import {
  Alert,
  Button,
  Input,
  StatusBadge,
} from "@/shared/components/workspace-controls";
import { DataTable } from "@/shared/components/workspace-records";
import type { DataColumn } from "@/shared/components/workspace-records";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { reais } from "@/shared/lib/brl";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";
import { useMediaQuery } from "@/shared/lib/use-media-query";

import { useOrderReview } from "../hooks/use-order-review";
import { confirmationOf, itemAlertsOf } from "../lib/order-review";
import type {
  ItemProblem,
  OrderReviewMode,
  ReviewAction,
  ReviewItem,
} from "../lib/order-review";
import { triageErrorMessage } from "../lib/triage-messages";
import { useConfirmOrder } from "../queries/document-queries";
import type {
  DocumentDetail,
  OrderProposal,
  ProposalItem,
} from "../types/document";
import { actionLink, sectionTitle } from "./triage-styles";
import { SourceExcerpt } from "./triage-details";

const OUTSIDE_PORTFOLIO =
  "Cliente de outra carteira: você não pode montar este pedido";

const term = "text-text-secondary text-sm";

/** A PDF becomes an order only once (PM, 2026-12-08). */
export function OrderConfirmed({ document }: { document: DocumentDetail }) {
  const { orderId, orderConfirmedBy, orderConfirmedAt } = document;
  return (
    <div className="grid justify-items-start gap-2">
      <Alert tone="neutral">Este documento já foi confirmado.</Alert>
      {orderConfirmedAt && (
        <p className="text-sm">
          Confirmado
          {orderConfirmedBy && ` por ${orderConfirmedBy.name}`} em{" "}
          {formatRecifeDateTime(parseAbsolute(orderConfirmedAt))}.
        </p>
      )}
      {orderId !== null && (
        <Link to={`/pedidos/${orderId}`} className={actionLink}>
          Abrir pedido
        </Link>
      )}
    </div>
  );
}

/** One proposed item: what was read, and its correction when editable. */
function ProposedItem({
  item,
  index,
  review,
  problem,
  alerts,
  editable,
  dispatch,
}: {
  item: ProposalItem;
  index: number;
  review: ReviewItem;
  problem: ItemProblem | undefined;
  /** The alerts of this item's product (US-019). */
  alerts: string[];
  editable: boolean;
  dispatch: (action: ReviewAction) => void;
}) {
  return (
    <fieldset
      className={`rounded-control-v2 grid min-w-0 gap-3 border p-3 ${item.needsReview && !review.removed ? "border-warning" : "border-hairline"}`}
    >
      <legend className="px-1 font-semibold wrap-anywhere">
        {item.description}
      </legend>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span>{item.unit}</span>
        {item.needsReview && <StatusBadge label="Revisar" tone="warning" />}
      </div>
      {item.needsReview && item.reviewReason && (
        <p className="text-sm">{item.reviewReason}</p>
      )}
      <SourceExcerpt source={item.source} />
      {alerts.map((message) => (
        <Alert key={message} tone="warning">
          {message}
        </Alert>
      ))}
      {!editable ? (
        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1">
            <dt className={term}>Código do produto</dt>
            <dd className="font-semibold">
              {item.productCode ?? "Não encontrado"}
            </dd>
          </div>
          <div className="grid gap-1">
            <dt className={term}>Quantidade</dt>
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
                problem?.missingQuantity ? "Falta a quantidade." : undefined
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
}

// The same-denomination labels recognized by the document proposal contract.
const unitAliases: Readonly<Record<string, string>> = {
  m: "M",
  mt: "M",
  mts: "M",
  metro: "M",
  metros: "M",
  rl: "RL",
  rolo: "RL",
  rolos: "RL",
  un: "UN",
  und: "UN",
  unid: "UN",
  unidade: "UN",
  unidades: "UN",
  pc: "UN",
  pca: "UN",
  peca: "UN",
  pecas: "UN",
  cx: "CX",
  caixa: "CX",
  caixas: "CX",
};

function knownUnit(unit: string | null | undefined) {
  const label = unit
    ?.trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    // Like the backend proposal, ignore punctuation such as "Un." or "Pç.".
    .replace(/[^a-z]/g, "");
  return label && Object.hasOwn(unitAliases, label) ? unitAliases[label] : null;
}

function ListedPrice({
  origin,
  cents,
  unit,
}: {
  origin: "PDF" | "ERP";
  cents: number;
  unit?: string | null;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 text-sm 2xl:justify-end">
      <span className={term}>{origin}</span>
      <span className="whitespace-nowrap">{reais(cents)}</span>
      {unit && <span className="wrap-anywhere">{unit}</span>}
    </div>
  );
}

function PriceComparison({ item }: { item: ProposalItem }) {
  const {
    printedPriceCents,
    printedUnit,
    erpPriceCents,
    unit,
    priceDifferenceCents,
  } = item;
  const pdfUnit = knownUnit(printedUnit);
  const showDifference =
    printedPriceCents != null &&
    erpPriceCents != null &&
    priceDifferenceCents != null &&
    priceDifferenceCents !== 0 &&
    pdfUnit !== null &&
    pdfUnit === knownUnit(unit);

  return (
    <div className="grid gap-1">
      {printedPriceCents !== null && (
        <ListedPrice
          origin="PDF"
          cents={printedPriceCents}
          unit={printedUnit}
        />
      )}
      {erpPriceCents != null && (
        <ListedPrice origin="ERP" cents={erpPriceCents} unit={unit} />
      )}
      {showDifference && (
        <strong className="text-warning text-sm whitespace-nowrap">
          {priceDifferenceCents > 0 ? "+" : "−"}
          {reais(Math.abs(priceDifferenceCents))}
        </strong>
      )}
    </div>
  );
}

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
  onOrderOpened,
}: {
  sessionKey: string;
  documentId: number;
  proposal: OrderProposal;
  mode: OrderReviewMode;
  onOrderOpened: (orderId: number) => void;
}) {
  const client = useApiClient();
  const confirm = useConfirmOrder(client, sessionKey, documentId);
  const [items, dispatch] = useOrderReview(proposal);
  const [attempted, setAttempted] = useState(false);
  const titleId = useId();
  const alertsTitleId = useId();
  const noticeId = useId();
  const wideReview = useMediaQuery("(min-width: 96rem)");
  const editable = mode === "edit" || mode === "no-customer";
  const showPrices =
    mode !== "confirmed" &&
    !confirm.isSuccess &&
    proposal.items.some((item) => item.printedPriceCents !== null);

  const confirmation = confirmationOf(items);
  const shown = attempted && !confirmation.ok ? confirmation : undefined;
  const problemOf = (index: number) =>
    shown?.reason === "items"
      ? shown.problems.find((problem) => problem.index === index)
      : undefined;

  const rows = proposal.items.map((item, index) => ({ item, index }));
  const columns: DataColumn<(typeof rows)[number]>[] = [
    {
      key: "review",
      header: "Revisão do item",
      fullWidthOnCards: true,
      cell: ({ item, index }) => (
        <ProposedItem
          item={item}
          index={index}
          review={items[index]}
          problem={problemOf(index)}
          alerts={itemAlertsOf(proposal, item.productCode)}
          editable={editable}
          dispatch={dispatch}
        />
      ),
    },
  ];
  if (showPrices) {
    columns.push({
      key: "prices",
      header: "Preço PDF / ERP",
      numeric: true,
      cell: ({ item }) => <PriceComparison item={item} />,
    });
  }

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
        Itens lidos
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
      <DataTable
        caption="Itens lidos"
        columns={columns}
        rows={rows}
        rowKey={({ index }) => index}
        layout={wideReview ? "table" : "cards"}
      />
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className={term}>Total pelo preço do ERP</span>
        <span className="font-semibold">{reais(proposal.totalCents)}</span>
      </p>
      {showPrices && (
        <p className={term}>Preços impressos no PDF não valem para o pedido</p>
      )}
      {shown?.reason === "items" && (
        <Alert>Confira os itens antes de abrir o pedido.</Alert>
      )}
      {shown?.reason === "all-removed" && (
        <Alert>Mantenha ao menos um item para abrir o pedido.</Alert>
      )}
      {confirm.isError && mode === "edit" && (
        <Alert>{triageErrorMessage("confirm-order", confirm.error)}</Alert>
      )}
      {mode === "outside-portfolio" && (
        <Alert tone="warning">
          <span id={noticeId}>{OUTSIDE_PORTFOLIO}</span>
        </Alert>
      )}
      {mode === "edit" && (
        <div>
          <Button busy={confirm.isPending} onClick={submit}>
            Confirmar e abrir o pedido
          </Button>
        </div>
      )}
      {mode === "outside-portfolio" && (
        <div>
          <Button disabled describedBy={noticeId}>
            Confirmar e abrir o pedido
          </Button>
        </div>
      )}
    </section>
  );
}
