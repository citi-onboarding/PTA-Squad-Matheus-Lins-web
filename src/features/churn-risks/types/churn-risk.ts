import { z } from "zod";

// Mirrors the backend `f27-churn-risks` contracts (#24): `GET /churn-risks`
// and `POST /churn-risks/{customerCode}/contacts`.
const timestamp = z.iso.datetime({ offset: true });

export const churnBandSchema = z.enum(["HIGH", "MEDIUM", "LOW"]);

const contactUserSchema = z.object({ id: z.number().int(), name: z.string() });

const lastContactSchema = z.object({
  contactedAt: timestamp,
  user: contactUserSchema,
  note: z.string().nullable(),
});

const churnRiskItemSchema = z.object({
  customerCode: z.string(),
  customerName: z.string(),
  segment: z.string(),
  seller: z.object({ code: z.string(), name: z.string().nullable() }),
  band: churnBandSchema,
  probability: z.number().min(0).max(1),
  mainReason: z.string(),
  calculatedAt: timestamp,
  lastPurchaseAt: timestamp.nullable(),
  revenueLast12MonthsCents: z.number().int(),
  lastContact: lastContactSchema.nullable(),
});

export const churnRiskListSchema = z.object({
  items: z.array(churnRiskItemSchema),
});

export const churnContactSchema = z.object({
  id: z.number().int(),
  customerCode: z.string(),
  contactedAt: timestamp,
  note: z.string().nullable(),
  user: contactUserSchema,
});

export type ChurnBand = z.infer<typeof churnBandSchema>;
export type ChurnLastContact = z.infer<typeof lastContactSchema>;
export type ChurnRiskItem = z.infer<typeof churnRiskItemSchema>;
export type ChurnContact = z.infer<typeof churnContactSchema>;

/** The filters kept in the address; empty strings mean "Todos". */
export type ChurnRiskAddressFilters = {
  band: ChurnBand | undefined;
  sellerCode: string;
  segment: string;
};

/** The listing filters sent to the API; `band` omitted lists HIGH and MEDIUM. */
export type ChurnRiskFilters = {
  band?: ChurnBand;
  sellerCode?: string;
  segment?: string;
};
