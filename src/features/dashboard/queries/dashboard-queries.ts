import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getWeeklyRevenue, listOverdueCustomers } from "../api/dashboard";

export function weeklyRevenueQueryOptions(
  client: ApiClient,
  sessionKey: string,
  week: string | undefined,
) {
  return queryOptions({
    queryKey: ["dashboard", "weekly-revenue", sessionKey, week ?? "current"],
    queryFn: () => getWeeklyRevenue(client, week),
    retry: false,
  });
}

export function overdueCustomersQueryOptions(
  client: ApiClient,
  sessionKey: string,
  sellerCode: string | undefined,
) {
  return queryOptions({
    queryKey: ["dashboard", "overdue-customers", sessionKey, sellerCode ?? ""],
    queryFn: () => listOverdueCustomers(client, sellerCode),
    retry: false,
  });
}
