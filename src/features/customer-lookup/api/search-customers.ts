import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerSearchResultSchema } from "../types/customer";
import type { CustomerSummary } from "../types/customer";

/** Sends the term as typed; without a term the API returns the portfolio. */
export async function searchCustomers(
  client: ApiClient,
  term?: string,
): Promise<CustomerSummary[]> {
  const result = await client.request("customers", {
    schema: customerSearchResultSchema,
    params: { q: term },
  });
  return result.items;
}
