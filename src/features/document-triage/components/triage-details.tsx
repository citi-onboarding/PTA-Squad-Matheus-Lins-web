import { useId } from "react";

import { StatusBadge } from "@/shared/components/workspace-controls";
import { formatCnpj } from "@/shared/lib/cnpj";

import { stepView } from "../lib/agent-steps";
import type {
  AgentStep,
  DocumentCustomer,
  ProposalSource,
} from "../types/document";
import { sectionTitle } from "./triage-styles";

const term = "text-text-secondary text-sm";

/** Where in the PDF a value came from. */
export function SourceExcerpt({ source }: { source: ProposalSource }) {
  return (
    <p className="text-text-secondary flex flex-wrap gap-x-2 text-sm">
      <span>Página {source.page}</span>
      <q className="wrap-anywhere">{source.text}</q>
    </p>
  );
}

/** The type and why the agent gave it (F18). */
export function TypeAndReason({
  type,
  reason,
}: {
  type: string;
  reason: string | null;
}) {
  return (
    <dl className="grid gap-3 sm:grid-cols-[auto_1fr] sm:gap-x-6">
      <dt className={term}>Tipo</dt>
      <dd className="font-semibold">{type}</dd>
      {reason && (
        <>
          <dt className={term}>Motivo</dt>
          <dd>{reason}</dd>
        </>
      )}
    </dl>
  );
}

/** The customer's identification only: never credit data (ADR 0015). */
export function CustomerBlock({
  customer,
}: {
  customer: DocumentCustomer | null;
}) {
  return (
    <div className="grid gap-1">
      <p className={term}>Cliente</p>
      {customer ? (
        <div className="grid gap-1">
          <p className="font-semibold wrap-anywhere">{customer.legalName}</p>
          <p className="text-text-secondary flex flex-wrap gap-x-4 text-sm">
            <span>{formatCnpj(customer.cnpj)}</span>
            <span>{customer.code}</span>
          </p>
          {customer.outsidePortfolio && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StatusBadge label="Fora da sua carteira" tone="warning" />
              <span className="text-sm">Carteira de outro vendedor</span>
            </div>
          )}
        </div>
      ) : (
        <p className="font-semibold">Cliente não identificado</p>
      )}
    </div>
  );
}

/** Text found in the document that the triage did not follow (RN-19). */
export function DocumentNotes({ notes }: { notes: string[] }) {
  const titleId = useId();
  if (notes.length === 0) return null;
  return (
    <section aria-labelledby={titleId} className="grid gap-2">
      <h3 id={titleId} className={sectionTitle}>
        Texto encontrado no documento
      </h3>
      <p className={term}>
        A triagem não segue instruções escritas no documento.
      </p>
      <ul className="grid gap-2">
        {notes.map((note, index) => (
          <li key={index}>
            <blockquote className="border-warning border-s-4 ps-3 wrap-anywhere italic">
              {note}
            </blockquote>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The agent steps in order: what was asked and what was found. */
export function AgentSteps({ steps }: { steps: AgentStep[] }) {
  const titleId = useId();
  if (steps.length === 0) return null;
  const ordered = steps.toSorted((a, b) => a.position - b.position);
  return (
    <section aria-labelledby={titleId} className="grid gap-2">
      <h3 id={titleId} className={sectionTitle}>
        Passos da triagem
      </h3>
      <ol className="grid gap-2">
        {ordered.map((step) => (
          <li
            key={step.position}
            aria-label={`Passo ${step.position}`}
            className="border-hairline grid gap-1 border-s-2 ps-3 text-sm"
          >
            <StepLines step={step} />
          </li>
        ))}
      </ol>
    </section>
  );
}

/** A step's Portuguese title and details (design D11). */
function StepLines({ step }: { step: AgentStep }) {
  const { title, details } = stepView(step);
  return (
    <>
      <span className="font-semibold wrap-anywhere">{title}</span>
      {details.map((detail, index) => (
        <span key={index} className="text-text-secondary wrap-anywhere">
          {detail}
        </span>
      ))}
    </>
  );
}
