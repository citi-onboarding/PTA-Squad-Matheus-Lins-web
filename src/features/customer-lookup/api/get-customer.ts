import type { ApiClient } from "@/shared/lib/api/create-client";

import { customerDetailSchema } from "../types/customer";
import type { CustomerDetail } from "../types/customer";

export function getCustomer(
  client: ApiClient,
  code: string,
): Promise<CustomerDetail> {
  return client.request(`customers/${encodeURIComponent(code)}`, {
    schema: customerDetailSchema,
  });
}
