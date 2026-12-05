import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  changeErrorMessage,
  isRepeatedAdd,
  refusesAdd,
  sumNotice,
} from "../lib/order-view";
import type { QueuedAdds } from "../lib/order-view";
import { useOrderChanges } from "../queries/order-queries";
import type { OrderChange } from "../queries/order-queries";
import type { OrderDetail } from "../types/order";

/** What the screen says about the latest changes. */
type ChangeMessages = {
  /** Why a change was not saved; none for 401, which ends the session. */
  error: string | undefined;
  /** A change refused before any request (RN-06). */
  refusal: string | null;
  /** The repeated-product sum, after the API confirms it. */
  notice: string | null;
};

const noMessages: ChangeMessages = {
  error: undefined,
  refusal: null,
  notice: null,
};

/**
 * Screen state of the order editor (design D3b), on top of the change queue:
 * the messages of the latest changes, the failures per line (so only that line
 * shows its saved quantity again, design D4), the adds still waiting, and
 * leaving or sending to the ERP (F07) only when no change waits and none failed.
 */
export function useOrderEditing(
  client: ApiClient,
  sessionKey: string,
  order: OrderDetail,
  onLeave: () => void,
  onSend: () => void,
) {
  const [messages, setMessages] = useState<ChangeMessages>(noMessages);
  const [failures, setFailures] = useState<Record<string, number>>({});
  const [leaving, setLeaving] = useState(false);
  // A send asked while changes are saving waits for them (F07); the ref is
  // read by the queue callbacks, the state shows the wait.
  const sendRequested = useRef(false);
  const [sendWaiting, setSendWaiting] = useState(false);
  const queuedAdds = useRef<Record<string, number>>({});

  function cancelSend() {
    sendRequested.current = false;
    setSendWaiting(false);
  }

  function settleAdd(change: OrderChange) {
    if (change.kind === "add") queuedAdds.current[change.productCode] -= 1;
  }

  const changes = useOrderChanges(client, sessionKey, order.id, {
    onSaved: (change) => {
      settleAdd(change);
      if (change.kind === "add" && change.repeated)
        setMessages((shown) => ({
          ...shown,
          notice: sumNotice(change.productCode),
        }));
    },
    onFailed: (change, error) => {
      settleAdd(change);
      setFailures((count) => ({
        ...count,
        [change.productCode]: (count[change.productCode] ?? 0) + 1,
      }));
      setMessages((shown) => ({ ...shown, error: changeErrorMessage(error) }));
      setLeaving(false);
      cancelSend();
    },
    onIdle: () => {
      if (!sendRequested.current) return;
      cancelSend();
      onSend();
    },
  });

  function send(change: OrderChange) {
    setMessages(noMessages);
    changes.send(change);
  }

  // Leave once every waiting change is answered; a failure cancels it above.
  const leave = useEffectEvent(onLeave);
  useEffect(() => {
    if (leaving && changes.waiting === 0) leave();
  }, [leaving, changes.waiting]);

  return {
    add(productCode: string) {
      const queued: QueuedAdds = queuedAdds.current;
      if (refusesAdd(order.items, queued, productCode)) {
        setMessages({
          ...noMessages,
          refusal: "Um pedido tem no máximo 50 itens",
        });
        return;
      }
      const repeated = isRepeatedAdd(order.items, queued, productCode);
      queuedAdds.current[productCode] = (queued[productCode] ?? 0) + 1;
      send({ kind: "add", productCode, repeated });
    },
    change: (productCode: string, quantity: number) =>
      send({ kind: "change", productCode, quantity }),
    remove: (productCode: string) => send({ kind: "remove", productCode }),
    dismissNotice: () => setMessages((shown) => ({ ...shown, notice: null })),
    requestLeave: () => setLeaving(true),
    leaving,
    /**
     * Sends to the ERP once every change is saved, so the ERP gets the order
     * the seller sees; a failed change cancels the send (F07).
     */
    requestSend() {
      if (changes.isIdle()) {
        onSend();
        return;
      }
      sendRequested.current = true;
      setSendWaiting(true);
    },
    sendWaiting,
    failures,
    ...messages,
  };
}
