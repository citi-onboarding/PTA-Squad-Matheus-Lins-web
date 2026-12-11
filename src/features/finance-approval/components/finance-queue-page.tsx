import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { PriceReviewDialog } from "@/shared/components/price-review-dialog";
import {
  Alert,
  Button,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { DataTable } from "@/shared/components/workspace-records";
import type { DataColumn } from "@/shared/components/workspace-records";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { reais } from "@/shared/lib/brl";

import {
  approvalFailure,
  approvalSuccess,
  refusalFailure,
} from "../lib/finance-messages";
import type { ApprovalResult } from "../lib/finance-messages";
import {
  financeQueueQueryOptions,
  orderProductsQueryOptions,
  useApproveOrder,
  useRefuseOrder,
} from "../queries/finance-queries";
import type { Approval } from "../queries/finance-queries";
import type { FinanceQueueItem } from "../types/finance-approval";
import { NoteDialog } from "./note-dialog";

type Notice = { tone: "neutral" | "warning" | "error"; text: string };
type PriceReview = {
  orderId: number;
  outcome: Extract<ApprovalResult, { kind: "price-changed" }>["outcome"];
};

const columns: DataColumn<FinanceQueueItem>[] = [
  { key: "number", header: "Pedido", cell: (item) => <span>#{item.id}</span> },
  {
    key: "customer",
    header: "Cliente",
    cell: (item) => (
      <span className="grid">
        <span className="wrap-anywhere">{item.customerName}</span>
        <span className="text-text-secondary text-sm tabular-nums">
          {item.customerCode}
        </span>
      </span>
    ),
  },
  { key: "seller", header: "Vendedor", cell: (item) => item.sellerName },
  {
    key: "total",
    header: "Total",
    numeric: true,
    cell: (item) => reais(item.totalCents),
  },
  {
    key: "limit",
    header: "Limite disponível",
    numeric: true,
    cell: (item) => reais(item.availableLimitCents),
  },
  {
    key: "excess",
    header: "Acima do limite",
    numeric: true,
    cell: (item) => reais(item.excessCents),
  },
  {
    key: "justification",
    header: "Justificativa",
    cell: (item) => <span className="wrap-anywhere">{item.justification}</span>,
  },
];

/**
 * `/financeiro/fila`: the orders awaiting finance, oldest forward first, with
 * Aprovar (which sends the order to the ERP) and Recusar (F08, US-008).
 */
export function FinanceQueuePage({ sessionKey }: { sessionKey: string }) {
  const client = useApiClient();
  const queue = useQuery(financeQueueQueryOptions(client, sessionKey));
  const { mutation: approval, refresh } = useApproveOrder(client, sessionKey);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [priceReview, setPriceReview] = useState<PriceReview | null>(null);
  const [refusingId, setRefusingId] = useState<number | null>(null);
  const approvingId = approval.isPending ? approval.variables.orderId : null;

  function approve(request: Approval) {
    setNotice(null);
    approval.mutate(request, {
      onSuccess: (sent) => {
        setPriceReview(null);
        setNotice({
          tone: "neutral",
          text: approvalSuccess(request.orderId, sent.erpOrderNumber),
        });
        void refresh();
      },
      onError: (error) => {
        const result = approvalFailure(request.orderId, error);
        if (result.kind === "price-changed") {
          setPriceReview({ orderId: request.orderId, outcome: result.outcome });
          return;
        }
        setPriceReview(null);
        setNotice({ tone: result.tone, text: result.text });
        void refresh();
      },
    });
  }

  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-4">
      <h1 className="font-heading text-2xl leading-tight font-bold tracking-tight">
        Fila do financeiro
      </h1>
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      {queue.isPending ? (
        <LoadingIndicator label="Carregando a fila…" />
      ) : queue.isError ? (
        <div className="grid justify-items-start gap-3">
          <Alert>Não foi possível carregar a fila.</Alert>
          <Button variant="secondary" onClick={() => void queue.refetch()}>
            Tentar de novo
          </Button>
        </div>
      ) : queue.data.length === 0 ? (
        <Alert tone="neutral">Nenhum pedido aguardando</Alert>
      ) : (
        <DataTable
          caption="Fila do financeiro"
          columns={columns}
          rows={queue.data}
          rowKey={(item) => item.id}
          tableFrom="xl"
          rowAction={(item) => (
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              <Button
                ariaLabel={`Aprovar pedido #${String(item.id)}`}
                busy={approvingId === item.id}
                onClick={() => approve({ orderId: item.id })}
              >
                Aprovar
              </Button>
              <Button
                variant="secondary"
                ariaLabel={`Recusar pedido #${String(item.id)}`}
                disabled={approvingId === item.id}
                onClick={() => setRefusingId(item.id)}
              >
                Recusar
              </Button>
            </div>
          )}
        />
      )}
      {priceReview && (
        <FinancePriceReview
          sessionKey={sessionKey}
          review={priceReview}
          busy={approval.isPending}
          onConfirm={() =>
            approve({
              orderId: priceReview.orderId,
              priceReviewId: priceReview.outcome.priceReviewId,
            })
          }
          onClose={() => setPriceReview(null)}
        />
      )}
      {refusingId !== null && (
        <RefuseDialog
          sessionKey={sessionKey}
          orderId={refusingId}
          onRefused={() => {
            setRefusingId(null);
            setNotice({
              tone: "neutral",
              text: `Pedido #${String(refusingId)} recusado.`,
            });
          }}
          onClose={() => setRefusingId(null)}
        />
      )}
    </section>
  );
}

/** The F07 price dialog, naming the products from the order (design D3). */
function FinancePriceReview({
  sessionKey,
  review,
  busy,
  onConfirm,
  onClose,
}: {
  sessionKey: string;
  review: PriceReview;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const client = useApiClient();
  const products = useQuery(
    orderProductsQueryOptions(client, sessionKey, review.orderId),
  );
  return (
    <PriceReviewDialog
      outcome={review.outcome}
      describe={(code) =>
        products.data?.items.find((item) => item.productCode === code)
          ?.description
      }
      busy={busy}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

function RefuseDialog({
  sessionKey,
  orderId,
  onRefused,
  onClose,
}: {
  sessionKey: string;
  orderId: number;
  onRefused: () => void;
  onClose: () => void;
}) {
  const client = useApiClient();
  const refusal = useRefuseOrder(client, sessionKey, orderId);
  return (
    <NoteDialog
      title={`Recusar pedido #${String(orderId)}`}
      description="O pedido recusado não pode ser enviado ao ERP. O vendedor verá o motivo."
      label="Motivo da recusa"
      emptyError="Escreva o motivo da recusa."
      tooLongError="O motivo pode ter até 500 caracteres."
      submitLabel="Confirmar recusa"
      busy={refusal.isPending}
      failure={refusal.isError ? refusalFailure(refusal.error) : null}
      onSubmit={(reason) => refusal.mutate(reason, { onSuccess: onRefused })}
      onClose={onClose}
    />
  );
}
