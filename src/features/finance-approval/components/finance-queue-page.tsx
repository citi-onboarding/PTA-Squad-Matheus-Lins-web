import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  Alert,
  Button,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { DataTable } from "@/shared/components/workspace-records";
import type { DataColumn } from "@/shared/components/workspace-records";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { reais } from "@/shared/lib/brl";

import { useQueueApproval } from "../hooks/use-queue-approval";
import { financeQueueQueryOptions } from "../queries/finance-queries";
import type { FinanceQueueItem } from "../types/finance-approval";
import { FinancePriceReview } from "./finance-price-review";
import { RefuseOrderDialog } from "./refuse-order-dialog";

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
  const approval = useQueueApproval(client, sessionKey);
  const [refusingId, setRefusingId] = useState<number | null>(null);
  const { notice, priceReview } = approval;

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
            <QueueActions
              orderId={item.id}
              approving={approval.approvingId === item.id}
              locked={approval.sending}
              onApprove={() => approval.approve(item.id)}
              onRefuse={() => setRefusingId(item.id)}
            />
          )}
        />
      )}
      {priceReview && (
        <FinancePriceReview
          sessionKey={sessionKey}
          review={priceReview}
          busy={approval.sending}
          onConfirm={() => approval.confirmPrices(priceReview)}
          onClose={approval.closePriceReview}
        />
      )}
      {refusingId !== null && (
        <RefuseOrderDialog
          sessionKey={sessionKey}
          orderId={refusingId}
          onRefused={() => {
            setRefusingId(null);
            approval.announce(`Pedido #${String(refusingId)} recusado.`);
          }}
          onClose={() => setRefusingId(null)}
        />
      )}
    </section>
  );
}

/** Aprovar and Recusar of one order, named with its number for screen readers. */
function QueueActions({
  orderId,
  approving,
  locked,
  onApprove,
  onRefuse,
}: {
  orderId: number;
  /** This order's approval is running: "Aprovar" shows that it is sending. */
  approving: boolean;
  /** Any approval is running: one at a time, so every order waits for it. */
  locked: boolean;
  onApprove: () => void;
  onRefuse: () => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap justify-end gap-2">
      <Button
        ariaLabel={`Aprovar pedido #${String(orderId)}`}
        busy={approving}
        disabled={locked}
        onClick={onApprove}
      >
        Aprovar
      </Button>
      <Button
        variant="secondary"
        ariaLabel={`Recusar pedido #${String(orderId)}`}
        disabled={locked}
        onClick={onRefuse}
      >
        Recusar
      </Button>
    </div>
  );
}
