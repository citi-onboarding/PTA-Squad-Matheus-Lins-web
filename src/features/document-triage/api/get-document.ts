/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { DocumentDetail } from "../types/document";

/** One document with its triage, proposals, and agent runs (F18–F20). */
export function getDocument(
  _client: ApiClient,
  _id: number,
): Promise<DocumentDetail> {
  return Promise.reject(new Error("Not implemented"));
}
