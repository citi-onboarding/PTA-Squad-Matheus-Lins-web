import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  Alert,
  Button,
  LoadingIndicator,
  Select,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import {
  BAND_FILTER_OPTIONS,
  bandFrom,
  filterOptions,
  listingFilters,
  selectOptions,
} from "../lib/churn-risk-view";
import { churnRiskListQueryOptions } from "../queries/churn-risk-queries";
import type { ChurnRiskAddressFilters } from "../types/churn-risk";
import { ChurnRiskTable } from "./churn-risk-table";
import { ContactDialog } from "./contact-dialog";

/** Clientes em risco: customers at risk with filters and contacts (US-027). */
export function ChurnRisksPage({
  sessionKey,
  filters,
  canRecordContact,
  onFilter,
}: {
  /** The current session; lists are cached per session (RN-08). */
  sessionKey: string;
  filters: ChurnRiskAddressFilters;
  /** Whether the user's role marks contacts from the list (manager). */
  canRecordContact: boolean;
  onFilter: (next: ChurnRiskAddressFilters) => void;
}) {
  const client = useApiClient();
  const { band, sellerCode, segment } = filters;
  const { shown, ofBand } = listingFilters(filters);
  const list = useQuery(churnRiskListQueryOptions(client, sessionKey, shown));
  const bandList = useQuery(
    churnRiskListQueryOptions(client, sessionKey, ofBand),
  );
  const options = filterOptions(bandList.data ?? []);
  const [contactFor, setContactFor] = useState<string>();

  const filtered = Boolean(band || sellerCode || segment);

  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Clientes em risco
      </h1>
      <div className="grid min-w-0 gap-3 md:grid-cols-3">
        <Select
          label="Faixa de risco"
          value={band ?? ""}
          options={BAND_FILTER_OPTIONS}
          onChange={(next) => onFilter({ ...filters, band: bandFrom(next) })}
        />
        <Select
          label="Vendedor"
          value={sellerCode}
          options={selectOptions(options.sellers, sellerCode)}
          onChange={(next) => onFilter({ ...filters, sellerCode: next })}
        />
        <Select
          label="Segmento"
          value={segment}
          options={selectOptions(options.segments, segment)}
          onChange={(next) => onFilter({ ...filters, segment: next })}
        />
      </div>
      {list.isPending ? (
        <LoadingIndicator />
      ) : list.isError ? (
        <div className="grid justify-items-start gap-3">
          <Alert>Não foi possível carregar os clientes em risco.</Alert>
          <Button variant="secondary" onClick={() => void list.refetch()}>
            Tentar de novo
          </Button>
        </div>
      ) : list.data.length === 0 ? (
        <Alert tone="neutral">
          {filtered
            ? "Nenhum cliente encontrado com esses filtros."
            : "Nenhum cliente em risco no momento."}
        </Alert>
      ) : (
        <ChurnRiskTable
          items={list.data}
          {...(canRecordContact && {
            onRecordContact: (item) => setContactFor(item.customerCode),
          })}
        />
      )}
      {contactFor && (
        <ContactDialog
          sessionKey={sessionKey}
          customerCode={contactFor}
          onRecorded={() => setContactFor(undefined)}
          onClose={() => setContactFor(undefined)}
        />
      )}
    </section>
  );
}
