import { useQuery } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import {
  Alert,
  Button,
  Input,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { customerSearchQueryOptions } from "../queries/customer-queries";
import { CustomerResults } from "./customer-results";

/** Pause after the last change of the field before searching. */
const SEARCH_DELAY_MS = 300;

type CustomerSearchPageProps = {
  /** The current session; results are cached per session (RN-08). */
  sessionKey: string;
  /** The term kept in the URL; empty means the whole portfolio. */
  term: string;
  onSearch: (term: string) => void;
  /** Manager and finance see every portfolio, so they see the seller. */
  showSeller: boolean;
  /** Shown above the search (the seller's high-risk customers, F28). */
  highlights?: ReactNode;
};

/** Customer search by name, code, or CNPJ (US-004). */
export function CustomerSearchPage({
  sessionKey,
  term,
  onSearch,
  showSeller,
  highlights,
}: CustomerSearchPageProps) {
  const client = useApiClient();
  const search = useQuery(customerSearchQueryOptions(client, sessionKey, term));
  const [draft, setDraft] = useState(term);
  const typed = draft.trim();
  // Follow a term changed from outside (back button, a link) without
  // remounting, which would drop the keyboard focus from the field. A term
  // that only echoes the draft keeps the draft, so a space being typed stays.
  const [shownTerm, setShownTerm] = useState(term);
  if (term !== shownTerm) {
    setShownTerm(term);
    if (term !== typed) setDraft(term);
  }

  // Search while typing: once the field rests for a moment (US-004).
  const searchAfterPause = useEffectEvent((next: string) => onSearch(next));
  useEffect(() => {
    if (typed === term) return;
    const timer = setTimeout(() => searchAfterPause(typed), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typed, term]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(typed);
  }

  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Clientes
      </h1>
      {highlights}
      <form
        role="search"
        onSubmit={submit}
        className="flex min-w-0 flex-wrap items-end gap-3"
      >
        <div className="min-w-0 flex-1 basis-60">
          <Input
            label="Buscar cliente"
            type="search"
            leadingIcon="search"
            value={draft}
            onChange={setDraft}
            placeholder="Nome, código ou CNPJ"
          />
        </div>
        <Button type="submit">Buscar</Button>
      </form>
      {search.isPending ? (
        <LoadingIndicator />
      ) : search.isError ? (
        <div className="grid justify-items-start gap-3">
          <Alert>Não foi possível buscar os clientes.</Alert>
          <Button variant="secondary" onClick={() => void search.refetch()}>
            Tentar de novo
          </Button>
        </div>
      ) : search.data.length === 0 ? (
        <Alert tone="neutral">Nenhum cliente encontrado</Alert>
      ) : (
        <>
          {search.isPlaceholderData && (
            <p role="status" className="text-text-secondary text-sm">
              Atualizando resultados…
            </p>
          )}
          <CustomerResults customers={search.data} showSeller={showSeller} />
        </>
      )}
    </section>
  );
}
