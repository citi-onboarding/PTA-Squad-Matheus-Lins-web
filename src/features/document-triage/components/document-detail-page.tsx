import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import {
  Alert,
  Button,
  LoadingIndicator,
  StatusBadge,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { ApiError } from "@/shared/lib/api/errors";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import { triageErrorMessage } from "../lib/triage-messages";
import {
  SPENDING_LIMIT_ERROR,
  latestRun,
  notesOf,
  statusLabel,
  triageState,
  typeLabel,
} from "../lib/triage-view";
import type { TriageState } from "../lib/triage-view";
import {
  documentQueryOptions,
  useChooseCustomer,
} from "../queries/document-queries";
import type { DocumentDetail } from "../types/document";
import { ContractReview } from "./contract-review";
import { CustomerChoice } from "./customer-choice";
import { OrderReview } from "./order-review";
import type { OrderReviewMode } from "./order-review";
import { PdfViewer } from "./pdf-viewer";
import { actionLink, surface } from "./triage-styles";
import {
  AgentSteps,
  CustomerBlock,
  DocumentNotes,
  TypeAndReason,
} from "./triage-details";

const backLinkClassName =
  "text-text-secondary hover:text-text inline-flex min-h-11 items-center gap-2 text-sm font-semibold";

function BackLink() {
  return (
    <Link to="/triagem" className={backLinkClassName}>
      <ArrowLeft aria-hidden="true" className="size-4" />
      Voltar para a triagem
    </Link>
  );
}

/** A document the person cannot see, or an invalid address (RN-08). */
export function DocumentNotFound() {
  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 justify-items-start gap-4">
      <BackLink />
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Documento não encontrado
      </h1>
    </section>
  );
}

type DetailProps = {
  sessionKey: string;
  /** Only the manager saves contracts (RN-08). */
  canSaveContract: boolean;
  /** Opens the Draft order on the new-order screen (design D8). */
  onOrderOpened: (orderId: number) => void;
};

/** The message of a triage that has no result to review (F18). */
function TriageStateMessage({
  kind,
}: {
  kind: Exclude<TriageState["kind"], "result">;
}) {
  switch (kind) {
    case "processing":
      return (
        <Alert tone="neutral">
          <span>A triagem está em andamento.</span>{" "}
          <span>Esta página se atualiza sozinha.</span>
        </Alert>
      );
    case "unreadable":
      return <Alert>Não foi possível ler este arquivo</Alert>;
    case "spending-limit":
      return (
        <Alert>
          <strong>{SPENDING_LIMIT_ERROR}</strong>{" "}
          <span>A triagem não rodou.</span>
        </Alert>
      );
    case "invalid-answer":
      // The AI answered outside the format twice (US-023).
      return <Alert>A leitura do documento falhou. Nada foi gravado.</Alert>;
    case "failed":
      // Never the run's own error text (design D6).
      return <Alert>A análise deste documento falhou.</Alert>;
  }
}

/** Why an order document without a customer cannot be confirmed yet. */
const missingCustomerMessage = (hasOptions: boolean) =>
  hasOptions
    ? "Escolha o cliente antes de abrir o pedido."
    : "Cliente não identificado: não é possível abrir este pedido pela triagem.";

/** How the order review opens: editable, or read-only and why (design D10). */
function orderReviewMode(document: DocumentDetail): OrderReviewMode {
  if (document.orderConfirmedAt) return "confirmed";
  if (document.customer?.outsidePortfolio) return "outside-portfolio";
  return "edit";
}

/** A PDF becomes an order only once (PM, 2026-12-08). */
function OrderConfirmed({ document }: { document: DocumentDetail }) {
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

/** The findings of a DONE document, to review and confirm (F18–F20). */
function TriageFindings({
  document,
  sessionKey,
  canSaveContract,
  onOrderOpened,
}: DetailProps & { document: DocumentDetail }) {
  const client = useApiClient();
  // Here, not in CustomerChoice: a 409 message outlives the options.
  const choose = useChooseCustomer(client, sessionKey, document.id);
  const isOther = document.type === "OTHER";
  const hasOptions = !document.customer && document.customerOptions.length > 0;

  return (
    <>
      <TypeAndReason
        type={typeLabel(document.type)}
        reason={document.typeReason}
      />
      {!isOther && <CustomerBlock customer={document.customer} />}
      {!isOther && hasOptions && (
        <CustomerChoice
          options={document.customerOptions}
          choosing={choose.isPending ? choose.variables : undefined}
          onChoose={(code) => choose.mutate(code)}
        />
      )}
      {choose.isError && (
        <Alert>{triageErrorMessage("choose-customer", choose.error)}</Alert>
      )}
      {document.type === "ORDER" && !document.customer && (
        <Alert tone="warning">{missingCustomerMessage(hasOptions)}</Alert>
      )}
      {document.type === "ORDER" && document.orderConfirmedAt && (
        <OrderConfirmed document={document} />
      )}
      {document.type === "ORDER" && document.proposal && (
        <OrderReview
          key={document.id}
          sessionKey={sessionKey}
          documentId={document.id}
          proposal={document.proposal}
          mode={orderReviewMode(document)}
          canConfirm={document.customer !== null}
          onOrderOpened={onOrderOpened}
        />
      )}
      {document.type === "CONTRACT" && document.contractProposal && (
        <ContractReview
          key={document.id}
          sessionKey={sessionKey}
          documentId={document.id}
          proposal={document.contractProposal}
          documentCustomerCode={document.customerCode}
          canSave={canSaveContract}
        />
      )}
      {!isOther && <DocumentNotes notes={notesOf(document)} />}
      <AgentSteps steps={latestRun(document)?.steps ?? []} />
    </>
  );
}

/** What the triage found, below or beside the PDF (F18–F20). */
function TriageResult(props: DetailProps & { document: DocumentDetail }) {
  const { kind } = triageState(props.document);
  return (
    <section aria-label="Resultado da triagem" className={surface}>
      {kind === "result" ? (
        <TriageFindings {...props} />
      ) : (
        <TriageStateMessage kind={kind} />
      )}
    </section>
  );
}

/** One document: its PDF next to the triage result (F18–F20). */
export function DocumentDetailPage({
  id,
  ...props
}: DetailProps & { id: number }) {
  const client = useApiClient();
  const detail = useQuery(documentQueryOptions(client, props.sessionKey, id));

  if (detail.isPending)
    return <LoadingIndicator label="Carregando documento…" />;
  if (detail.isError)
    return detail.error instanceof ApiError && detail.error.status === 404 ? (
      <DocumentNotFound />
    ) : (
      <section className="mx-auto grid w-full max-w-6xl min-w-0 justify-items-start gap-3">
        <BackLink />
        <Alert>Não foi possível carregar o documento.</Alert>
        <Button variant="secondary" onClick={() => void detail.refetch()}>
          Tentar de novo
        </Button>
      </section>
    );

  const document = detail.data;
  return (
    <section className="mx-auto grid w-full max-w-7xl min-w-0 gap-5">
      <div className="grid justify-items-start gap-2">
        <BackLink />
        <h1 className="font-heading text-2xl font-bold tracking-tight wrap-anywhere">
          {document.fileName}
        </h1>
        <p className="text-text-secondary flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <StatusBadge label={statusLabel(document.status)} />
          <span>
            Enviado em{" "}
            {formatRecifeDateTime(parseAbsolute(document.uploadedAt))} por{" "}
            {document.uploadedBy.name}
          </span>
        </p>
      </div>
      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <PdfViewer
          sessionKey={props.sessionKey}
          id={document.id}
          fileName={document.fileName}
        />
        <TriageResult document={document} {...props} />
      </div>
    </section>
  );
}
