import { queryOptions, skipToken } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  getMonthlyRevenue,
  getMonthRevenue,
  getWeeklyRevenue,
  listOverdueCustomers,
} from "../api/dashboard";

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

export function monthlyRevenueQueryOptions(
  client: ApiClient,
  sessionKey: string,
) {
  return queryOptions({
    queryKey: ["dashboard", "monthly-revenue", sessionKey],
    queryFn: () => getMonthlyRevenue(client),
    retry: false,
  });
}

/** The detail of a month; idle while no month is chosen (F15 design D7). */
export function monthRevenueQueryOptions(
  client: ApiClient,
  sessionKey: string,
  month: string | undefined,
) {
  return queryOptions({
    queryKey: ["dashboard", "monthly-revenue", sessionKey, month ?? ""],
    queryFn: month ? () => getMonthRevenue(client, month) : skipToken,
    retry: false,
  });
}
