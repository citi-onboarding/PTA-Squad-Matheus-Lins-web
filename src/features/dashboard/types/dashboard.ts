import { z } from "zod";

const cents = z.number().int();
const civilDate = z.iso.date();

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

export type WeeklyRevenue = z.infer<typeof weeklyRevenueSchema>;
export type OverdueCustomer = z.infer<typeof overdueCustomersSchema>[number];

/** What the page address keeps: `?semana=` and `?vendedor=` (design D1). */
export type DashboardFilters = {
  /** Any day of the chosen week, as `YYYY-MM-DD`; absent = current week. */
  week?: string | undefined;
  /** The seller code of the overdue filter; absent = every seller. */
  sellerCode?: string | undefined;
};
