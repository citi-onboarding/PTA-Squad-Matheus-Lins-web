import { queryOptions, useMutation } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { forwardDocument } from "../api/forward-document";
import { listInbox } from "../api/list-inbox";
import type { ForwardDestination } from "../types/document-forward";

// Keyed by the session: the API answers each role with its own inbox (RN-08).
// No automatic retry: the page offers "Tentar de novo".

export function inboxQueryOptions(client: ApiClient, sessionKey: string) {
  return queryOptions({
    queryKey: ["document-inbox", sessionKey],
    queryFn: () => listInbox(client),
    retry: false,
  });
}

/** Forwards one document; the host refreshes the document it shows. */
export function useForwardDocument(client: ApiClient, documentId: number) {
  return useMutation({
    mutationFn: ({ to, note }: { to: ForwardDestination; note: string }) =>
      forwardDocument(client, documentId, to, note),
  });
}
