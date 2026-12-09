import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  historyLoadIssuesSchema,
  historyLoadReportSchema,
} from "../types/history-load";
import type {
  HistoryLoadIssues,
  HistoryLoadReport,
  IssueFilter,
} from "../types/history-load";

/** `GET /history-load/report`: the latest load of each file (F12, US-012). */
export function getHistoryLoadReport(
  client: ApiClient,
): Promise<HistoryLoadReport> {
  return client.request("history-load/report", {
    schema: historyLoadReportSchema,
  });
}

/** `GET /history-load/issues` with the chosen filters, 50 per page. */
export function listHistoryLoadIssues(
  client: ApiClient,
  filter: IssueFilter,
): Promise<HistoryLoadIssues> {
  return client.request("history-load/issues", {
    schema: historyLoadIssuesSchema,
    params: {
      file: filter.file,
      treatment: filter.treatment,
      reason: filter.reason,
      page: filter.page,
    },
  });
}
