import type { ApiClient } from "@/shared/lib/api/create-client";

import { inboxSchema } from "../types/document-forward";
import type { InboxItem } from "../types/document-forward";

/** The documents forwarded to the user's role, newest first (backend F24). */
export async function listInbox(client: ApiClient): Promise<InboxItem[]> {
  const result = await client.request("documents/inbox", {
    schema: inboxSchema,
  });
  return result.items;
}
