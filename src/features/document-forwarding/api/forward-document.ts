import type { ApiClient } from "@/shared/lib/api/create-client";

import { documentForwardedSchema } from "../types/document-forward";
import type {
  DocumentForwarded,
  ForwardDestination,
} from "../types/document-forward";

/**
 * Forwards an out-of-standard document once (US-024). The server sets who and
 * when; a blank note is sent as null.
 */
export function forwardDocument(
  client: ApiClient,
  documentId: number,
  to: ForwardDestination,
  note: string,
): Promise<DocumentForwarded> {
  const trimmed = note.trim();
  return client.request(`documents/${String(documentId)}/forward`, {
    method: "POST",
    body: { to, note: trimmed || null },
    schema: documentForwardedSchema,
  });
}
