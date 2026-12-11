import { z } from "zod";

// Mirrors the backend `f24-document-forward` contracts (#41): the `other`
// block of `GET /documents/{id}`, `POST /documents/{id}/forward`, and
// `GET /documents/inbox`.
const timestamp = z.iso.datetime({ offset: true });

export const forwardDestinationSchema = z.enum(["FINANCE", "MANAGER"]);
export type ForwardDestination = z.infer<typeof forwardDestinationSchema>;

export const documentForwardedSchema = z.object({
  to: forwardDestinationSchema,
  byName: z.string(),
  at: timestamp,
});
export type DocumentForwarded = z.infer<typeof documentForwardedSchema>;

export const otherDocumentSchema = z.object({
  summary: z.string(),
  suggestion: z
    .object({ to: forwardDestinationSchema, reason: z.string() })
    .nullable(),
  forwarded: documentForwardedSchema.nullable(),
});
export type OtherDocument = z.infer<typeof otherDocumentSchema>;

const inboxItemSchema = z.object({
  id: z.number().int(),
  fileName: z.string(),
  summary: z.string(),
  forwardedByName: z.string(),
  forwardedAt: timestamp,
  note: z.string().nullable(),
});
export type InboxItem = z.infer<typeof inboxItemSchema>;

export const inboxSchema = z.object({ items: z.array(inboxItemSchema) });
