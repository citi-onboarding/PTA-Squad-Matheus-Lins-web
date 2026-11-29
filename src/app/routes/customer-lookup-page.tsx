import { useSearchParams } from "react-router-dom";

import {
  customerPreviewUser,
  getCustomerFixture,
} from "@/features/customer-lookup/customer-fixtures";
import { CustomerLookup } from "@/features/customer-lookup/customer-lookup";

export function CustomerLookupPage() {
  const [params] = useSearchParams();
  return (
    <CustomerLookup
      customer={getCustomerFixture(params.get("cenario"))}
      viewer={customerPreviewUser}
    />
  );
}
