/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { DocumentCreated } from "../types/document";

/** Sends one PDF as the multipart field `file` (F18, US-018). */
export function uploadDocument(
  _client: ApiClient,
  _file: File,
): Promise<DocumentCreated> {
  return Promise.reject(new Error("Not implemented"));
}
