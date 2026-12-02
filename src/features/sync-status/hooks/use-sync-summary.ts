import { useQuery } from "@tanstack/react-query";

import { useApiClient } from "@/shared/lib/api/api-client-context";

import { summarizeSync } from "../lib/sync-summary";
import { syncStatusQueryOptions } from "../queries/sync-status-query";

/** The sync summary shared by the header indicator and the ERP banner. */
export function useSyncSummary() {
  const client = useApiClient();
  return useQuery({
    ...syncStatusQueryOptions(client),
    select: summarizeSync,
  });
}
