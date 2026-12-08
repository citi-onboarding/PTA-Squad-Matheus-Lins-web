/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
import type { ApiClient } from "@/shared/lib/api/create-client";

/** The stored PDF, read with the session (backend PR #30, design D2). */
export function getDocumentFile(
  _client: ApiClient,
  _id: number,
): Promise<Blob> {
  return Promise.reject(new Error("Not implemented"));
}
