import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerDetailSchema } from "../types/customer";
import type { CustomerDetail } from "../types/customer";

/** Asks the API to read the customer from the ERP now (F03, US-003). */
export function refreshCustomer(
  client: ApiClient,
  code: string,
): Promise<CustomerDetail> {
  return client.request(`customers/${encodeURIComponent(code)}/refresh`, {
    method: "POST",
    schema: customerDetailSchema,
  });
}
