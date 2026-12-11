import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  handleContractNotice,
  listContractNotices,
} from "../api/contract-notices";
import type { ContractNotice } from "../types/contract-notice";

const noticeQueueKey = (sessionKey: string) =>
  ["contract-notices", sessionKey] as const;

/**
 * The notice queue of this session, shared by the banner and the page (design
 * D1). Disabled for roles other than the manager, so they never request it.
 */
export function contractNoticeQueryOptions(
  client: ApiClient,
  sessionKey: string,
  enabled: boolean,
) {
  return queryOptions({
    queryKey: noticeQueueKey(sessionKey),
    queryFn: () => listContractNotices(client),
    enabled,
    retry: false,
    staleTime: 60_000,
  });
}

/** Marks a notice as handled; on success it leaves the cached queue at once. */
export function useHandleContractNotice(client: ApiClient, sessionKey: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ contractId, note }: { contractId: number; note: string }) =>
      handleContractNotice(client, contractId, note),
    onSuccess: (_handled, { contractId }) => {
      queryClient.setQueryData<ContractNotice[]>(
        noticeQueueKey(sessionKey),
        (queue) => queue?.filter((notice) => notice.contractId !== contractId),
      );
      void queryClient.invalidateQueries({
        queryKey: noticeQueueKey(sessionKey),
      });
    },
  });
}

/** Asks the queue again, after a refused handling (409). */
export function useReloadContractNotices(sessionKey: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: noticeQueueKey(sessionKey) });
}
