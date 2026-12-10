import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  contractNoticeListSchema,
  noticeHandledSchema,
} from "../types/contract-notice";
import type { ContractNotice, NoticeHandled } from "../types/contract-notice";

/** `GET /contract-notices`: the notices to send, closest deadline first (US-022). */
export async function listContractNotices(
  client: ApiClient,
): Promise<ContractNotice[]> {
  const result = await client.request("contract-notices", {
    schema: contractNoticeListSchema,
  });
  return result.items;
}

/** Marks the contract's current notice as handled; a blank note is not sent. */
export function handleContractNotice(
  client: ApiClient,
  contractId: number,
  note: string,
): Promise<NoticeHandled> {
  const trimmed = note.trim();
  return client.request(`contract-notices/${String(contractId)}/handled`, {
    method: "POST",
    body: trimmed ? { note: trimmed } : {},
    schema: noticeHandledSchema,
  });
}
