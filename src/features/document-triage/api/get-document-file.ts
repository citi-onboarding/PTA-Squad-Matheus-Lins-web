import type { ApiClient } from "@/shared/lib/api/create-client";

/** The stored PDF, read with the session (backend PR #30, design D2). */
export function getDocumentFile(client: ApiClient, id: number): Promise<Blob> {
  return client.requestBlob(`documents/${id}/file`, {
    headers: { Accept: "application/pdf" },
  });
}
