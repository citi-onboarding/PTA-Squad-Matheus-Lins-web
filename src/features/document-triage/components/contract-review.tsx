import { useId, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  Alert,
  Button,
  Input,
  StatusBadge,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { reais } from "@/shared/lib/brl";

import { contractBodyFrom, contractFormFrom } from "../lib/contract-form";
import type {
  ContractFormErrors,
  ContractFormValues,
} from "../lib/contract-form";
import { triageErrorMessage } from "../lib/triage-messages";
import { useSaveContract } from "../queries/document-queries";
import type {
  ContractField,
  ContractProposal,
  FieldReview,
} from "../types/document";
import { SourceExcerpt } from "./order-review";
import { sectionTitle } from "./surface";

/** A field marked for review stands out with its reason and excerpt. */
function ReviewNote({ review }: { review: FieldReview }) {
  if (!review.needsReview) return null;
  return (
    <div className="grid gap-1">
      <div>
        <StatusBadge label="Revisar" tone="warning" />
      </div>
      {review.reviewReason && <p className="text-sm">{review.reviewReason}</p>}
      {review.source && <SourceExcerpt source={review.source} />}
    </div>
  );
}

/** `2026-12-31` → `31/12/2026`. */
const calendar = (date: string | null) =>
  date ? date.split("-").reverse().join("/") : null;

const NOT_FOUND = "Não encontrado";

/** The proposal as a seller sees it: read-only (F20 task decision). */
function ReadOnlyContract({ proposal }: { proposal: ContractProposal }) {
  const rows: [ContractField, string, ReactNode][] = [
    ["number", "Número do contrato", proposal.number],
    ["customerCode", "Código do cliente", proposal.customerCode],
    ["startDate", "Início", calendar(proposal.startDate)],
    ["endDate", "Término", calendar(proposal.endDate)],
    [
      "noticeDays",
      "Aviso prévio",
      proposal.noticeDays === null ? null : `${proposal.noticeDays} dias`,
    ],
    [
      "autoRenewal",
      "Renovação automática",
      proposal.autoRenewal === null
        ? null
        : proposal.autoRenewal
          ? "Sim"
          : "Não",
    ],
    [
      "paymentTermDays",
      "Prazos de pagamento",
      proposal.paymentTermDays && `${proposal.paymentTermDays.join(", ")} dias`,
    ],
    [
      "minimumMonthlyVolumeCents",
      "Volume mínimo mensal",
      proposal.minimumMonthlyVolumeCents === null
        ? null
        : reais(proposal.minimumMonthlyVolumeCents),
    ],
  ];
  return (
    <>
      <Alert tone="neutral">Somente a gerente pode salvar contratos.</Alert>
      <dl className="grid gap-3">
        {rows.map(([field, label, value]) => (
          <div key={field} className="grid gap-1">
            <dt className="text-text-secondary text-sm">{label}</dt>
            <dd className="font-semibold wrap-anywhere">
              {value ?? NOT_FOUND}
            </dd>
            <ReviewNote review={proposal.fields[field]} />
          </div>
        ))}
      </dl>
    </>
  );
}

/** The manager corrects and saves the proposal (F20, US-020). */
function ContractForm({
  sessionKey,
  documentId,
  proposal,
  documentCustomerCode,
}: {
  sessionKey: string;
  documentId: number;
  proposal: ContractProposal;
  documentCustomerCode: string | null;
}) {
  const client = useApiClient();
  const save = useSaveContract(client, sessionKey);
  const [values, setValues] = useState<ContractFormValues>(() =>
    contractFormFrom(proposal, documentCustomerCode),
  );
  const [errors, setErrors] = useState<ContractFormErrors>({});
  const renewalId = useId();

  const set =
    <K extends keyof ContractFormValues>(key: K) =>
    (value: ContractFormValues[K]) =>
      setValues((current) => ({ ...current, [key]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = contractBodyFrom(values, {
      documentId,
      hasAmendment: proposal.hasAmendment,
    });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    save.mutate(result.body);
  }

  if (save.isSuccess)
    return (
      <div className="grid justify-items-start gap-3">
        <Alert tone="neutral">Contrato salvo</Alert>
        <Link
          to="/contratos"
          className="text-primary inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
        >
          Ver contratos
        </Link>
      </div>
    );

  const field = (
    key: Exclude<keyof ContractFormValues, "autoRenewal">,
    review: ContractField,
    label: string,
    options: { type?: "date"; inputMode?: "numeric"; hint?: string } = {},
  ) => (
    <div className="grid gap-2">
      <Input
        label={label}
        value={values[key]}
        onChange={set(key)}
        error={errors[key]}
        {...options}
      />
      <ReviewNote review={proposal.fields[review]} />
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("number", "number", "Número do contrato")}
        {field("customerCode", "customerCode", "Código do cliente")}
        {field("startDate", "startDate", "Início", { type: "date" })}
        {field("endDate", "endDate", "Término", { type: "date" })}
        {field("noticeDays", "noticeDays", "Aviso prévio (dias)", {
          inputMode: "numeric",
        })}
        {field(
          "paymentTermDays",
          "paymentTermDays",
          "Prazos de pagamento (dias)",
          { hint: "Separados por vírgula, por exemplo 30, 60, 90." },
        )}
        {field(
          "minimumMonthlyVolume",
          "minimumMonthlyVolumeCents",
          "Volume mínimo mensal (R$)",
        )}
        <div className="grid gap-2">
          <div className="flex min-h-11 items-center gap-3">
            <input
              id={renewalId}
              type="checkbox"
              checked={values.autoRenewal}
              onChange={(event) => set("autoRenewal")(event.target.checked)}
              className="accent-primary size-5"
            />
            <label htmlFor={renewalId} className="font-semibold">
              Renovação automática
            </label>
          </div>
          <ReviewNote review={proposal.fields.autoRenewal} />
        </div>
      </div>
      {save.isError && (
        <Alert>{triageErrorMessage("save-contract", save.error)}</Alert>
      )}
      <div>
        <Button type="submit" busy={save.isPending}>
          Salvar contrato
        </Button>
      </div>
    </form>
  );
}

/** The contract proposal of a contract document (F20, US-020). */
export function ContractReview({
  sessionKey,
  documentId,
  proposal,
  documentCustomerCode,
  canSave,
}: {
  sessionKey: string;
  documentId: number;
  proposal: ContractProposal;
  documentCustomerCode: string | null;
  /** Only the manager saves contracts (RN-08). */
  canSave: boolean;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="grid gap-4">
      <h3 id={titleId} className={sectionTitle}>
        Contrato proposto
      </h3>
      {proposal.hasAmendment && (
        <Alert tone="warning">Este contrato tem aditivo</Alert>
      )}
      {canSave ? (
        <ContractForm
          sessionKey={sessionKey}
          documentId={documentId}
          proposal={proposal}
          documentCustomerCode={documentCustomerCode}
        />
      ) : (
        <ReadOnlyContract proposal={proposal} />
      )}
    </section>
  );
}
