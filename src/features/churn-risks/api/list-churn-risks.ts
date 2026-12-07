import type { ApiClient } from "@/shared/lib/api/create-client";

import { churnRiskListSchema } from "../types/churn-risk";
import type { ChurnRiskFilters, ChurnRiskItem } from "../types/churn-risk";

/** The customers at risk the user may see, highest risk first (backend F27). */
export async function listChurnRisks(
  client: ApiClient,
  filters: ChurnRiskFilters,
): Promise<ChurnRiskItem[]> {
  const result = await client.request("churn-risks", {
    schema: churnRiskListSchema,
    params: filters,
  });
  return result.items;
}
