import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  overdueCustomersSchema,
  weeklyRevenueSchema,
} from "../types/dashboard";
import type { OverdueCustomer, WeeklyRevenue } from "../types/dashboard";

/** `GET /dashboard/weekly-revenue`: the week of `week`, or the current one. */
export function getWeeklyRevenue(
  client: ApiClient,
  week: string | undefined,
): Promise<WeeklyRevenue> {
  return client.request("dashboard/weekly-revenue", {
    schema: weeklyRevenueSchema,
    params: { week },
  });
}

/** `GET /dashboard/overdue-customers`: one portfolio, or all of them. */
export function listOverdueCustomers(
  client: ApiClient,
  sellerCode: string | undefined,
): Promise<OverdueCustomer[]> {
  return client.request("dashboard/overdue-customers", {
    schema: overdueCustomersSchema,
    params: { sellerCode },
  });
}
