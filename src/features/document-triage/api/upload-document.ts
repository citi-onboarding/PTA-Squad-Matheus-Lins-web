import type { ApiClient } from "@/shared/lib/api/create-client";

import { documentCreatedSchema } from "../types/document";
import type { DocumentCreated } from "../types/document";

/** A 10 MB upload needs longer than the default request time (design D1). */
const UPLOAD_TIMEOUT_MS = 60_000;

/** Sends one PDF as the multipart field `file` (F18, US-018). */
export function uploadDocument(
  client: ApiClient,
  file: File,
): Promise<DocumentCreated> {
  const body = new FormData();
  body.append("file", file);
  return client.request("documents", {
    method: "POST",
    body,
    schema: documentCreatedSchema,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}
