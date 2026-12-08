/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { ContractBody, SavedContract } from "../types/document";

/** Saves the reviewed contract (F20, US-020; manager only, RN-08). */
export function saveContract(
  _client: ApiClient,
  _body: ContractBody,
): Promise<SavedContract> {
  return Promise.reject(new Error("Not implemented"));
}
