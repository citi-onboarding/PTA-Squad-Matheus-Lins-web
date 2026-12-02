import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getSyncStatus } from "../api/get-sync-status";

const FIVE_MINUTES_MS = 5 * 60_000;

export function syncStatusQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: ["sync", "status"],
    queryFn: () => getSyncStatus(client),
    refetchInterval: FIVE_MINUTES_MS,
  });
}
