import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent } from "react";

import {
  Alert,
  Button,
  Input,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { customerSearchQueryOptions } from "../queries/customer-queries";
import { CustomerResults } from "./customer-results";

type CustomerSearchPageProps = {
  /** The current session; results are cached per session (RN-08). */
  sessionKey: string;
  /** The term kept in the URL; empty means the whole portfolio. */
  term: string;
  onSearch: (term: string) => void;
  /** Manager and finance see every portfolio, so they see the seller. */
  showSeller: boolean;
};

/** Customer search by name, code, or CNPJ (US-004). */
export function CustomerSearchPage({
  sessionKey,
  term,
  onSearch,
  showSeller,
}: CustomerSearchPageProps) {
  const client = useApiClient();
  const search = useQuery(customerSearchQueryOptions(client, sessionKey, term));
  const [draft, setDraft] = useState(term);
  // Follow a term changed from outside (back button, a link) without
  // remounting, which would drop the keyboard focus from the field.
  const [shownTerm, setShownTerm] = useState(term);
  if (term !== shownTerm) {
    setShownTerm(term);
    setDraft(term);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(draft.trim());
  }

  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Clientes
      </h1>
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
        <CustomerResults customers={search.data} showSeller={showSeller} />
      )}
    </section>
  );
}
