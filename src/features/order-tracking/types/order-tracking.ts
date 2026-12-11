import { z } from "zod";

// Mirrors the backend `f09-order-tracking` contracts: `GET /orders`,
// `GET /orders/:id`, and `GET /orders/:id/history`.
const cents = z.number().int();

export const orderStatusSchema = z.enum([
  "DRAFT",
  "CREDIT_BLOCKED",
  "SUBMITTING",
  "SENT_TO_ERP",
  "SUBMIT_ERROR",
  "AWAITING_FINANCE",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
]);

/** The statuses the listing filters by, in the order the filter offers them. */
export const TRACKED_ORDER_STATUSES = [
  "DRAFT",
  "CREDIT_BLOCKED",
  // Task #36: the finance statuses (#34), in the order of the flow.
  "AWAITING_FINANCE",
  "APPROVED",
  "REJECTED",
  "SUBMITTING",
  "SENT_TO_ERP",
  "SUBMIT_ERROR",
  "CANCELLED",
] as const;

const orderSourceSchema = z.enum(["PORTAL", "PDF"]);
const orderPersonSchema = z.object({ id: z.number().int(), name: z.string() });

const orderSummarySchema = z.object({
  id: z.number().int(),
  customerCode: z.string(),
  customerName: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  totalCents: cents,
  status: orderStatusSchema,
  erpOrderNumber: z.number().int().nullable(),
  source: orderSourceSchema,
  createdBy: orderPersonSchema,
});

export const orderListSchema = z.object({ items: z.array(orderSummarySchema) });

const trackedOrderItemSchema = z.object({
  productCode: z.string(),
  description: z.string(),
  unit: z.string(),
  quantity: z.number().int(),
  unitPriceCents: cents,
  subtotalCents: cents,
});

export const trackedOrderDetailSchema = z.object({
  id: z.number().int(),
  customerCode: z.string(),
  customerName: z.string(),
  status: orderStatusSchema,
  items: z.array(trackedOrderItemSchema),
  totalCents: cents,
  erpOrderNumber: z.number().int().nullable(),
  source: orderSourceSchema,
  createdAt: z.iso.datetime({ offset: true }),
  createdBy: orderPersonSchema,
  canEdit: z.boolean(),
  // F08 (backend f08-finance-approval): null when absent.
  forwardJustification: z.string().nullable().default(null),
  refusalReason: z.string().nullable().default(null),
});

const orderHistoryEntrySchema = z.object({
  from: orderStatusSchema.nullable(),
  to: orderStatusSchema,
  at: z.iso.datetime({ offset: true }),
  user: orderPersonSchema.nullable(),
  note: z.string().nullable(),
});

export const orderHistorySchema = z.object({
  items: z.array(orderHistoryEntrySchema),
});

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type TrackedOrderStatus = (typeof TRACKED_ORDER_STATUSES)[number];
export type OrderSource = z.infer<typeof orderSourceSchema>;
export type OrderPerson = z.infer<typeof orderPersonSchema>;
export type OrderSummary = z.infer<typeof orderSummarySchema>;
export type TrackedOrderItem = z.infer<typeof trackedOrderItemSchema>;
export type TrackedOrderDetail = z.infer<typeof trackedOrderDetailSchema>;
export type OrderHistoryEntry = z.infer<typeof orderHistoryEntrySchema>;

export type OrderListFilters = {
  q?: string;
  status?: TrackedOrderStatus;
  customerCode?: string;
  /** Who created the order; the manager and finance only (task #36). */
  sellerUserId?: number;
};

/** `GET /orders/sellers`: the users who created orders (task #36). */
export const orderSellersSchema = z.object({
  items: z.array(orderPersonSchema),
});
export type OrderSeller = z.infer<typeof orderPersonSchema>;
