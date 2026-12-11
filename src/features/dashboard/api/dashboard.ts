import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  monthlyRevenueSchema,
  monthRevenueSchema,
  overdueCustomersSchema,
  weeklyRevenueSchema,
} from "../types/dashboard";
import type {
  MonthlyRevenue,
  MonthRevenue,
  OverdueCustomer,
  WeeklyRevenue,
} from "../types/dashboard";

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

/** `GET /dashboard/monthly-revenue`: every month from 2025-01 (F15). */
export function getMonthlyRevenue(client: ApiClient): Promise<MonthlyRevenue> {
  return client.request("dashboard/monthly-revenue", {
    schema: monthlyRevenueSchema,
  });
}

/** `GET /dashboard/monthly-revenue/:month`: one month by seller and category. */
export function getMonthRevenue(
  client: ApiClient,
  month: string,
): Promise<MonthRevenue> {
  return client.request(
    `dashboard/monthly-revenue/${encodeURIComponent(month)}`,
    { schema: monthRevenueSchema },
  );
}
