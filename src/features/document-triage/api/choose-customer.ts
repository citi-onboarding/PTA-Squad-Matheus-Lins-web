/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { DocumentDetail } from "../types/document";

/** Chooses the document's customer among its options (F18, US-018). */
export function chooseCustomer(
  _client: ApiClient,
  _id: number,
  _customerCode: string,
): Promise<DocumentDetail> {
  return Promise.reject(new Error("Not implemented"));
}
