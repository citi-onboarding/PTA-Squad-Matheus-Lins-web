import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useApiClient } from "@/shared/lib/api/api-client-context";

import { forwardFailure } from "../lib/finance-messages";
import { useForwardToFinance } from "../queries/finance-queries";

/**
 * Forwards one order to finance with a justification (F08, US-008).
 *
 * From the order builder (design D8), `prepare` runs first: the order is
 * forwarded only when it resolves true, and then the order detail opens. Any
 * other outcome of `prepare` stays with the builder (F07): the dialog closes.
 */
export function useForwardOrder(
  sessionKey: string,
  orderId: number,
  prepare: (() => Promise<boolean>) | undefined,
  onClose: () => void,
) {
  const client = useApiClient();
  const navigate = useNavigate();
  const forward = useForwardToFinance(client, sessionKey, orderId);
  const [preparing, setPreparing] = useState(false);

  async function submit(justification: string) {
    if (prepare) {
      setPreparing(true);
      const blocked = await prepare();
      setPreparing(false);
      if (!blocked) {
        onClose();
        return;
      }
    }
    forward.mutate(justification, {
      onSuccess: () => {
        onClose();
        if (prepare) void navigate(`/pedidos/${String(orderId)}/detalhes`);
      },
    });
  }

  return {
    busy: preparing || forward.isPending,
    failure: forward.isError ? forwardFailure(forward.error) : null,
    submit: (justification: string) => void submit(justification),
  };
}
