import { queryOptions } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  getHistoryLoadReport,
  listHistoryLoadIssues,
} from "../api/history-load";
import type { IssueFilter } from "../types/history-load";

export function historyLoadReportQueryOptions(
  client: ApiClient,
  sessionKey: string,
) {
  return queryOptions({
    queryKey: ["history-load", "report", sessionKey],
    queryFn: () => getHistoryLoadReport(client),
    retry: false,
  });
}

export function historyLoadIssuesQueryOptions(
  client: ApiClient,
  sessionKey: string,
  filter: IssueFilter,
) {
  return queryOptions({
    queryKey: [
      "history-load",
      "issues",
      sessionKey,
      filter.file,
      filter.treatment,
      filter.reason,
      filter.page,
    ],
    queryFn: () => listHistoryLoadIssues(client, filter),
    retry: false,
  });
}
