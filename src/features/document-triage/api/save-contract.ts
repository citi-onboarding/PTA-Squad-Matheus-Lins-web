import type { ApiClient } from "@/shared/lib/api/create-client";

import { savedContractSchema } from "../types/document";
import type { ContractBody, SavedContract } from "../types/document";

/** Saves the reviewed contract (F20, US-020; manager only, RN-08). */
export function saveContract(
  client: ApiClient,
  body: ContractBody,
): Promise<SavedContract> {
  return client.request("contracts", {
    method: "POST",
    body,
    schema: savedContractSchema,
  });
}
