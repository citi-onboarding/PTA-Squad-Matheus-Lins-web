import type { ApiClient } from "@/shared/lib/api/create-client";

import { churnContactSchema } from "../types/churn-risk";
import type { ChurnContact } from "../types/churn-risk";

/**
 * Records a contact with a customer (US-027). The server sets the contact
 * time; a blank note is sent as null.
 */
export function recordContact(
  client: ApiClient,
  customerCode: string,
  note: string,
): Promise<ChurnContact> {
  const trimmed = note.trim();
  return client.request(
    `churn-risks/${encodeURIComponent(customerCode)}/contacts`,
    {
      method: "POST",
      body: { note: trimmed || null },
      schema: churnContactSchema,
    },
  );
}
