import type { ApiClient } from "@/shared/lib/api/create-client";

import { productSearchResultSchema } from "../types/order";
import type { CatalogProduct } from "../types/order";

/** Active products only (RN-04); the API filters them. */
export async function searchProducts(
  client: ApiClient,
  term: string,
): Promise<CatalogProduct[]> {
  const result = await client.request("products", {
    schema: productSearchResultSchema,
    params: { q: term },
  });
  return result.items;
}
