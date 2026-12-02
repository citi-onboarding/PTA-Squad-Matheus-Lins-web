import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getCustomer } from "../api/get-customer";
import { refreshCustomer } from "../api/refresh-customer";
import { searchCustomers } from "../api/search-customers";
import { finalRecordError } from "../lib/customer-view";

// Keyed by the session: the API answers each session with the portfolio of
// its user and role (RN-08), so a new sign-in in the same tab, even by the
// same user with another role, never reuses the previous results.
// No automatic retry: 403 and 404 are final, and other failures offer
// "Tentar de novo".
export function customerSearchQueryOptions(
  client: ApiClient,
  sessionKey: string,
  term: string,
) {
  return queryOptions({
    queryKey: ["customers", sessionKey, "search", term],
    queryFn: () => searchCustomers(client, term || undefined),
    retry: false,
    // While the next term loads, keep the previous results of the same
    // session on screen; never show another session's customers (RN-08).
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === sessionKey ? previous : undefined,
  });
}

export function customerDetailQueryOptions(
  client: ApiClient,
  sessionKey: string,
  code: string,
) {
  return queryOptions({
    queryKey: ["customers", sessionKey, "detail", code],
    queryFn: () => getCustomer(client, code),
    retry: false,
  });
}

/**
 * Refreshes the record from the ERP (F03, US-003). The answer is the whole
 * record, so it is written straight into the record cache with no second GET;
 * a customer no longer accessible or gone leaves no data behind (RN-08).
 * `refreshed` stays true for the rest of the visit after the first success,
 * also while or after a later refresh runs or fails (design D3).
 */
export function useCustomerRefresh(
  client: ApiClient,
  sessionKey: string,
  code: string,
) {
  const queryClient = useQueryClient();
  const { queryKey } = customerDetailQueryOptions(client, sessionKey, code);
  const [refreshed, setRefreshed] = useState(false);
  const mutation = useMutation({
    mutationFn: () => refreshCustomer(client, code),
    onSuccess: (customer) => {
      queryClient.setQueryData(queryKey, customer);
      setRefreshed(true);
    },
    onError: (error) => {
      if (finalRecordError(error)) queryClient.removeQueries({ queryKey });
    },
  });
  return { ...mutation, refreshed };
}

export type CustomerRefresh = ReturnType<typeof useCustomerRefresh>;
