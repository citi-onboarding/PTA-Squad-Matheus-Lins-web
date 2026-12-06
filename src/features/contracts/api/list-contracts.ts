import type { ApiClient } from "@/shared/lib/api/create-client";

import { contractListSchema } from "../types/contract";
import type { Contract, ContractFilter } from "../types/contract";

/** `GET /contracts` with the chosen filters; the API sorts and calculates the state. */
export async function listContracts(
  client: ApiClient,
  filter: ContractFilter,
): Promise<Contract[]> {
  const result = await client.request("contracts", {
    schema: contractListSchema,
    params: { status: filter.status, customerCode: filter.customerCode },
  });
  return result.items;
}
