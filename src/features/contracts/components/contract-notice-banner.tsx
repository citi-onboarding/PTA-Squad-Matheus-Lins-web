import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { Alert } from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { noticeCountText } from "../lib/contract-view";
import { contractNoticeQueryOptions } from "../queries/contract-notice-queries";

/**
 * Shown to the manager on every internal page while the notice queue holds a
 * contract (F22, US-022). The layout passes the session, since a feature does
 * not read another feature; other roles never request the queue (design D2).
 */
export function ContractNoticeBanner({
  sessionKey,
  isManager,
}: {
  sessionKey: string | null;
  isManager: boolean;
}) {
  const client = useApiClient();
  const { data: notices } = useQuery(
    contractNoticeQueryOptions(
      client,
      sessionKey ?? "",
      isManager && sessionKey !== null,
    ),
  );
  if (!isManager || !notices?.length) return null;

  return (
    <Alert tone="warning">
      <span>{noticeCountText(notices.length)}</span>{" "}
      <Link to="/contratos/avisos" className="text-text-accent underline">
        Ver avisos
      </Link>
    </Alert>
  );
}
