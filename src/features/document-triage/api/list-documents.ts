import type { ApiClient } from "@/shared/lib/api/create-client";

import { documentListSchema } from "../types/document";
import type { DocumentSummary } from "../types/document";

/** The documents the user may see, newest first (backend F23, RN-08). */
export async function listDocuments(
  client: ApiClient,
): Promise<DocumentSummary[]> {
  const result = await client.request("documents", {
    schema: documentListSchema,
  });
  return result.items;
}
