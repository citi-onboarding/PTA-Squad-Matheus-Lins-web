import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { listChurnRisks } from "../api/list-churn-risks";
import { recordContact } from "../api/record-contact";
import type { ChurnRiskFilters } from "../types/churn-risk";

// Keyed by the session: the API answers each session with its user's
// portfolio and contacts (RN-08). Every filter that changes the answer is in
// the key. No automatic retry: the page offers "Tentar de novo".

export function churnRiskListQueryOptions(
  client: ApiClient,
  sessionKey: string,
  filters: ChurnRiskFilters,
) {
  return queryOptions({
    queryKey: ["churn-risks", sessionKey, "list", filters],
    queryFn: () => listChurnRisks(client, filters),
    retry: false,
  });
}

/** Records a contact; every listing of the session is asked again after it. */
export function useRecordContact(client: ApiClient, sessionKey: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      customerCode,
      note,
    }: {
      customerCode: string;
      note: string;
    }) => recordContact(client, customerCode, note),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["churn-risks", sessionKey, "list"],
      }),
  });
}
