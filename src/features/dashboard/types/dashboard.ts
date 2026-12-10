import { z } from "zod";

import { isMonth } from "../lib/month-view";

const cents = z.number().int();
const civilDate = z.iso.date();
/** A `YYYY-MM` month (F15 design D7): anything else breaks the contract. */
const month = z.string().refine(isMonth);

/** `GET /dashboard/weekly-revenue` (task #22, RN-17): integer cents. */
export const weeklyRevenueSchema = z.object({
  weekStart: civilDate,
  weekEnd: civilDate,
  totalCents: cents,
  previousTotalCents: cents,
  variationCents: cents,
  variationPercent: z.number().nullable(),
  bySeller: z.array(
    z.object({
      sellerCode: z.string(),
      sellerName: z.string(),
      totalCents: cents,
    }),
  ),
  byState: z.array(z.object({ state: z.string(), totalCents: cents })),
  lastSyncAt: z.iso.datetime({ offset: true }).nullable(),
});

/** `GET /dashboard/overdue-customers` (task #22, RN-01): most days late first. */
export const overdueCustomersSchema = z.array(
  z.object({
    code: z.string(),
    legalName: z.string(),
    sellerCode: z.string(),
    sellerName: z.string(),
    overdueCents: cents,
    maxDaysLate: z.number().int().nonnegative(),
    overdueCount: z.number().int().positive(),
  }),
);

/** `GET /dashboard/monthly-revenue` (F15, RN-17): 2025-01 to the current month. */
export const monthlyRevenueSchema = z.object({
  months: z.array(
    z.object({
      month,
      totalCents: cents,
      source: z.enum(["SPREADSHEET", "ERP"]),
    }),
  ),
  lastSyncAt: z.iso.datetime({ offset: true }).nullable(),
});

/** `GET /dashboard/monthly-revenue/:month` (F15): by seller and by category. */
export const monthRevenueSchema = z.object({
  month,
  totalCents: cents,
  bySeller: z.array(
    z.object({
      sellerCode: z.string(),
      sellerName: z.string(),
      totalCents: cents,
    }),
  ),
  byCategory: z.array(z.object({ category: z.string(), totalCents: cents })),
});

export type WeeklyRevenue = z.infer<typeof weeklyRevenueSchema>;
export type MonthlyRevenue = z.infer<typeof monthlyRevenueSchema>;
export type MonthRevenue = z.infer<typeof monthRevenueSchema>;
export type OverdueCustomer = z.infer<typeof overdueCustomersSchema>[number];

/** What the page address keeps: `?semana=`, `?vendedor=`, and `?mes=`. */
export type DashboardFilters = {
  /** Any day of the chosen week, as `YYYY-MM-DD`; absent = current week. */
  week?: string | undefined;
  /** The seller code of the overdue filter; absent = every seller. */
  sellerCode?: string | undefined;
  /** The chosen month as `YYYY-MM`, unchecked; absent = the default (F15 D2). */
  month?: string | undefined;
};
