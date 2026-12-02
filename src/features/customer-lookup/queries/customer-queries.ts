import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getCustomer } from "../api/get-customer";
import { searchCustomers } from "../api/search-customers";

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
