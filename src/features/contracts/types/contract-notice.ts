import { z } from "zod";

// Matches the backend `GET /contract-notices` and
// `POST /contract-notices/:contractId/handled` contract (backend change
// `f22-contract-notices`). Calendar dates are `YYYY-MM-DD`.
const calendarDate = z.iso.date();

export const contractNoticeSchema = z.object({
  contractId: z.number().int(),
  number: z.string(),
  customerCode: z.string(),
  customerName: z.string(),
  endDate: calendarDate,
  noticeDeadline: calendarDate,
  status: z.enum(["NOTICE_DUE", "NOTICE_OVERDUE"]),
});

export const contractNoticeListSchema = z.object({
  items: z.array(contractNoticeSchema),
});

export const noticeHandledSchema = z.object({
  handledBy: z.object({ id: z.number().int(), name: z.string() }),
  handledAt: z.iso.datetime({ offset: true }),
});

export type ContractNotice = z.infer<typeof contractNoticeSchema>;
export type NoticeHandled = z.infer<typeof noticeHandledSchema>;

/** The API refuses a longer note with 400 (backend change `f22-contract-notices`). */
export const NOTICE_NOTE_MAX_LENGTH = 500;
