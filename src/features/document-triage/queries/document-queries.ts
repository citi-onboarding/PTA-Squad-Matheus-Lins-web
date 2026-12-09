import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { chooseCustomer } from "../api/choose-customer";
import { confirmOrder } from "../api/confirm-order";
import { getDocument } from "../api/get-document";
import { getDocumentFile } from "../api/get-document-file";
import { listDocuments } from "../api/list-documents";
import { saveContract } from "../api/save-contract";
import { uploadDocument } from "../api/upload-document";
import { isProcessing } from "../lib/triage-view";
import type { ContractBody, OrderConfirmation } from "../types/document";

// Keyed by the session: the API answers each session with the documents its
// user may see (RN-08). No automatic retry: the screens offer "Tentar de
// novo" (design D4).

/** Asks again every 3 s while the agent runs; reads never re-run it (D3). */
const PROCESSING_REFRESH_MS = 3_000;

const listKey = (sessionKey: string) => ["documents", sessionKey] as const;
const detailKey = (sessionKey: string, id: number) =>
  ["documents", sessionKey, id] as const;

export function documentListQueryOptions(
  client: ApiClient,
  sessionKey: string,
) {
  return queryOptions({
    queryKey: listKey(sessionKey),
    queryFn: () => listDocuments(client),
    retry: false,
  });
}

export function documentQueryOptions(
  client: ApiClient,
  sessionKey: string,
  id: number,
) {
  return queryOptions({
    queryKey: detailKey(sessionKey, id),
    queryFn: () => getDocument(client, id),
    retry: false,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && isProcessing(status) ? PROCESSING_REFRESH_MS : false;
    },
  });
}

/** The PDF never changes; it is dropped soon after leaving (design D2). */
export function documentFileQueryOptions(
  client: ApiClient,
  sessionKey: string,
  id: number,
) {
  return queryOptions({
    queryKey: [...detailKey(sessionKey, id), "file"] as const,
    queryFn: () => getDocumentFile(client, id),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
}

/** Asks the list again without touching the open details and their PDFs. */
function useRefreshList(sessionKey: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({
      queryKey: listKey(sessionKey),
      exact: true,
    });
}

export function useUploadDocument(client: ApiClient, sessionKey: string) {
  const refreshList = useRefreshList(sessionKey);
  return useMutation({
    mutationFn: (file: File) => uploadDocument(client, file),
    onSuccess: () => refreshList(),
  });
}

/**
 * Chooses the customer. The answer is the document as it now is; after a
 * refusal (409) the detail is read again to show who chose first.
 */
export function useChooseCustomer(
  client: ApiClient,
  sessionKey: string,
  id: number,
) {
  const queryClient = useQueryClient();
  const refreshList = useRefreshList(sessionKey);
  return useMutation({
    mutationFn: (customerCode: string) =>
      chooseCustomer(client, id, customerCode),
    onSuccess: (document) => {
      queryClient.setQueryData(detailKey(sessionKey, id), document);
      void refreshList();
    },
    onError: () =>
      queryClient.invalidateQueries({
        queryKey: detailKey(sessionKey, id),
        exact: true,
      }),
  });
}

/**
 * Confirms the order. Success or refusal, the detail is read again so it
 * shows who confirmed it and going back never offers the confirmation again.
 */
export function useConfirmOrder(
  client: ApiClient,
  sessionKey: string,
  id: number,
) {
  const queryClient = useQueryClient();
  const refreshList = useRefreshList(sessionKey);
  const refreshDetail = () =>
    queryClient.invalidateQueries({
      queryKey: detailKey(sessionKey, id),
      exact: true,
    });
  return useMutation({
    mutationFn: (confirmation: OrderConfirmation) =>
      confirmOrder(client, id, confirmation),
    onSuccess: () => {
      void refreshDetail();
      void refreshList();
    },
    onError: () => refreshDetail(),
  });
}

/**
 * Saves the contract; the Contratos page reads its list again. Its key is
 * matched by value, without importing the contracts feature (design D4).
 */
export function useSaveContract(client: ApiClient, sessionKey: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ContractBody) => saveContract(client, body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["contracts", sessionKey] }),
  });
}
