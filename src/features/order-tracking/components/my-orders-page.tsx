import { useQuery } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useState } from "react";

import {
  Alert,
  Input,
  LoadingIndicator,
  Select,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import {
  STATUS_FILTER_OPTIONS,
  trackedStatusFrom,
} from "../lib/order-tracking-view";
import { orderListQueryOptions } from "../queries/order-tracking-queries";
import type {
  OrderListFilters,
  TrackedOrderStatus,
} from "../types/order-tracking";
import { LoadError } from "./order-cells";
import { OrderTable } from "./order-table";

/** Pause after the last change of the text filter before listing. */
const SEARCH_DELAY_MS = 300;

type MyOrdersPageProps = {
  /** The current session; lists are cached per session (RN-08). */
  sessionKey: string;
  /** The filters kept in the address. */
  q: string;
  status: TrackedOrderStatus | undefined;
  onFilter: (next: {
    q: string;
    status: TrackedOrderStatus | undefined;
  }) => void;
};

/** Meus pedidos: the user's and portfolio orders with filters (US-009). */
export function MyOrdersPage({
  sessionKey,
  q,
  status,
  onFilter,
}: MyOrdersPageProps) {
  const client = useApiClient();
  const filters: OrderListFilters = {
    ...(q && { q }),
    ...(status && { status }),
  };
  const list = useQuery(orderListQueryOptions(client, sessionKey, filters));
  const [draft, setDraft] = useState(q);
  const typed = draft.trim();
  // Follow a term changed from outside (the menu link clears it) without
  // dropping the keyboard focus from the field.
  const [shownQ, setShownQ] = useState(q);
  if (q !== shownQ) {
    setShownQ(q);
    if (q !== typed) setDraft(q);
  }

  const filterAfterPause = useEffectEvent((next: string) =>
    onFilter({ q: next, status }),
  );
  useEffect(() => {
    if (typed === q) return;
    const timer = setTimeout(() => filterAfterPause(typed), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typed, q]);

  const filtered = Boolean(q || status);

  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Meus pedidos
      </h1>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          onFilter({ q: typed, status });
        }}
        className="grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_16rem]"
      >
        <Input
          label="Buscar por cliente"
          type="search"
          leadingIcon="search"
          value={draft}
          onChange={setDraft}
          maxLength={100}
          placeholder="Nome ou código do cliente"
        />
        <Select
          label="Status"
          value={status ?? ""}
          options={STATUS_FILTER_OPTIONS}
          onChange={(next) =>
            onFilter({ q: typed, status: trackedStatusFrom(next) })
          }
        />
      </form>
      {list.isPending ? (
        <LoadingIndicator />
      ) : list.isError ? (
        <LoadError
          message="Não foi possível carregar os pedidos."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.length === 0 ? (
        <Alert tone="neutral">
          {filtered
            ? "Nenhum pedido encontrado para esses filtros"
            : "Você ainda não tem pedidos"}
        </Alert>
      ) : (
        <OrderTable
          caption="Meus pedidos"
          columns={[
            "number",
            "customer",
            "date",
            "total",
            "status",
            "erp",
            "createdBy",
          ]}
          orders={list.data}
          // Seven columns and the action do not fit beside the menu at 1024 px.
          tableFrom="xl"
        />
      )}
    </section>
  );
}
