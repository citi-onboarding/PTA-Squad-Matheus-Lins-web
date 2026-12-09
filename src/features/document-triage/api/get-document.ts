import type { ApiClient } from "@/shared/lib/api/create-client";

import { documentDetailSchema } from "../types/document";
import type { DocumentDetail } from "../types/document";

/** One document with its triage, proposals, and agent runs (F18–F20). */
export function getDocument(
  client: ApiClient,
  id: number,
): Promise<DocumentDetail> {
  return client.request(`documents/${id}`, { schema: documentDetailSchema });
}
