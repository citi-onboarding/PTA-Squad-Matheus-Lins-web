import { z } from "zod";

// Mirrors the backend `f08-finance-approval` contracts (#34): `FinanceQueue`,
// the order detail answered by the forward and the refusal, and the order items
// read for the price dialog. Only the fields the portal uses are kept.
const cents = z.number().int();

const financeQueueItemSchema = z.object({
  id: z.number().int().positive(),
  customerCode: z.string(),
  customerName: z.string(),
  sellerName: z.string(),
  totalCents: cents,
  /** The customer's current available credit (RN-01); may be negative. */
  availableLimitCents: cents,
  /** How much the total exceeds the available credit. */
  excessCents: cents,
  justification: z.string(),
  forwardedAt: z.iso.datetime({ offset: true }),
});

export const financeQueueSchema = z.object({
  items: z.array(financeQueueItemSchema),
});

/** The order after a forward or a refusal: the portal reads it again anyway. */
export const decidedOrderSchema = z.object({
  id: z.number().int(),
  status: z.string(),
});

/** The products of an order, to name them in the price dialog. */
export const orderProductsSchema = z.object({
  items: z.array(
    z.object({ productCode: z.string(), description: z.string() }),
  ),
});

export type FinanceQueueItem = z.infer<typeof financeQueueItemSchema>;
export type DecidedOrder = z.infer<typeof decidedOrderSchema>;
export type OrderProducts = z.infer<typeof orderProductsSchema>;
