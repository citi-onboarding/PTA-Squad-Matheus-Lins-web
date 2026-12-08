/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
import type { ApiClient } from "@/shared/lib/api/create-client";

import type { ConfirmedOrder, OrderConfirmation } from "../types/document";

/** Turns the corrected proposal into a Draft order (F19, US-019, RN-10). */
export function confirmOrder(
  _client: ApiClient,
  _id: number,
  _confirmation: OrderConfirmation,
): Promise<ConfirmedOrder> {
  return Promise.reject(new Error("Not implemented"));
}
