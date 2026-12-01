import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getCustomer } from "../api/get-customer";
import { searchCustomers } from "../api/search-customers";

// Keyed by the signed-in user: the API answers each user with their own
// portfolio (RN-08), so another user in the same tab must never reuse it.
// No automatic retry: 403 and 404 are final, and other failures offer
// "Tentar de novo".
export function customerSearchQueryOptions(
  client: ApiClient,
  viewerId: number,
  term: string,
) {
  return queryOptions({
    queryKey: ["customers", viewerId, "search", term],
    queryFn: () => searchCustomers(client, term || undefined),
    retry: false,
  });
}

export function customerDetailQueryOptions(
  client: ApiClient,
  viewerId: number,
  code: string,
) {
  return queryOptions({
    queryKey: ["customers", viewerId, "detail", code],
    queryFn: () => getCustomer(client, code),
    retry: false,
  });
}
