import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { listContracts } from "../api/list-contracts";
import type { ContractFilter } from "../types/contract";

export function contractListQueryOptions(
  client: ApiClient,
  sessionKey: string,
  filter: ContractFilter,
) {
  return queryOptions({
    queryKey: ["contracts", sessionKey, filter.status, filter.customerCode],
    queryFn: () => listContracts(client, filter),
    retry: false,
  });
}
