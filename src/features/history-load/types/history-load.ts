import { z } from "zod";

// Matches the backend `GET /history-load/report` and `GET /history-load/issues`
// contract (backend change `f12-history-load-report`).
export const HISTORY_LOAD_FILES = [
  "CUSTOMERS",
  "ORDERS",
  "RECEIVABLES",
] as const;
export const ISSUE_TREATMENTS = ["PENDING", "DISCARDED", "CORRECTED"] as const;

const file = z.enum(HISTORY_LOAD_FILES);
const treatment = z.enum(ISSUE_TREATMENTS);
const dateTime = z.iso.datetime({ offset: true });

export const historyLoadReportSchema = z.object({
  files: z.array(
    z.object({
      file,
      fileName: z.string(),
      runId: z.number().int(),
      startedAt: dateTime,
      finishedAt: dateTime.nullable(),
      result: z.string(),
      read: z.number().int(),
      loaded: z.number().int(),
      corrected: z.number().int(),
      discarded: z.number().int(),
      pending: z.number().int(),
      byProblem: z.array(
        z.object({
          treatment,
          reason: z.string(),
          reasonLabel: z.string(),
          count: z.number().int(),
        }),
      ),
    }),
  ),
});

export const historyLoadIssuesSchema = z.object({
  items: z.array(
    z.object({
      id: z.number().int(),
      file,
      rowNumber: z.number().int(),
      treatment,
      reason: z.string(),
      reasonLabel: z.string(),
      originalValue: z.string().nullable(),
      correctedValue: z.string().nullable(),
      /** F12 #33: the whole spreadsheet row of a pending or discarded issue. */
      rawRow: z.string().nullable(),
    }),
  ),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});

export type HistoryLoadReport = z.infer<typeof historyLoadReportSchema>;
export type FileReport = HistoryLoadReport["files"][number];
export type HistoryLoadIssues = z.infer<typeof historyLoadIssuesSchema>;
export type HistoryLoadIssue = HistoryLoadIssues["items"][number];
export type HistoryLoadFile = (typeof HISTORY_LOAD_FILES)[number];
export type IssueTreatment = (typeof ISSUE_TREATMENTS)[number];

/** The list filters, kept in the page address. */
export type IssueFilter = {
  file?: HistoryLoadFile | undefined;
  treatment?: IssueTreatment | undefined;
  reason?: string | undefined;
  page: number;
};

export function isHistoryLoadFile(value: unknown): value is HistoryLoadFile {
  return HISTORY_LOAD_FILES.some((item) => item === value);
}

export function isIssueTreatment(value: unknown): value is IssueTreatment {
  return ISSUE_TREATMENTS.some((item) => item === value);
}
