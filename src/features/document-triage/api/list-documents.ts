/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { DocumentSummary } from "../types/document";

/** The documents the user may see, newest first (backend F23, RN-08). */
export function listDocuments(_client: ApiClient): Promise<DocumentSummary[]> {
  return Promise.reject(new Error("Not implemented"));
}
