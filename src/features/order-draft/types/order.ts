import { z } from "zod";

// Matches the backend order draft contracts (PR #13): `OrderDetail`,
// `CatalogProduct`, and the customer fields the screen title uses.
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

const orderItemSchema = z.object({
  productCode: z.string(),
  description: z.string(),
  unit: z.string(),
  quantity: z.number().int(),
  unitPriceCents: cents,
  subtotalCents: cents,
});

export const orderDetailSchema = z.object({
  id: z.number().int(),
  customerCode: z.string(),
  status: orderStatusSchema,
  items: z.array(orderItemSchema),
  totalCents: cents,
  availableLimitCents: cents,
  excessCents: cents,
  /** Auto-save time. */
  updatedAt: z.iso.datetime({ offset: true }),
  /**
   * Whether this user may edit or submit the order (backend F09): a seller
   * reads portfolio orders created by someone else without changing them.
   */
  canEdit: z.boolean(),
});

const catalogProductSchema = z.object({
  code: z.string(),
  description: z.string(),
  unit: z.string(),
  listPriceCents: cents,
});

export const productSearchResultSchema = z.object({
  items: z.array(catalogProductSchema),
});

export const orderCustomerSchema = z.object({
  code: z.string(),
  legalName: z.string(),
  /** Shown when a submission is blocked by the customer status (US-007). */
  status: z.enum(["ACTIVE", "BLOCKED", "INACTIVE"]),
});

export type OrderDetail = z.infer<typeof orderDetailSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type CatalogProduct = z.infer<typeof catalogProductSchema>;
export type OrderCustomer = z.infer<typeof orderCustomerSchema>;
