import type { ApiClient } from "@/shared/lib/api/create-client";

import { documentDetailSchema } from "../types/document";
import type { DocumentDetail } from "../types/document";

/** Chooses the document's customer among its options (F18, US-018). */
export function chooseCustomer(
  client: ApiClient,
  id: number,
  customerCode: string,
): Promise<DocumentDetail> {
  return client.request(`documents/${id}/customer`, {
    method: "PATCH",
    body: { customerCode },
    schema: documentDetailSchema,
  });
}
