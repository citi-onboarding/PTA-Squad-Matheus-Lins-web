import { Trash2 } from "lucide-react";
import { useState } from "react";

import { Button, Input } from "@/shared/components/workspace-controls";
import { reais } from "@/shared/lib/brl";

import { parseQuantity } from "../lib/order-view";
import type { OrderItem } from "../types/order";

const QUANTITY_RULE = "Use um número inteiro de 1 a 9999";

/** One order line: the quantity is sent on blur or Enter, only when valid. */
export function OrderItemLine({
  item,
  failures,
  onChange,
  onRemove,
}: {
  item: OrderItem;
  /** Failed changes of this line; each one shows the saved quantity again. */
  failures: number;
  onChange: (quantity: number) => void;
  onRemove: () => void;
}) {
  const [text, setText] = useState(String(item.quantity));
  const [invalid, setInvalid] = useState(false);
  /** The quantity sent and not answered yet, so Enter then blur sends it once. */
  const [sent, setSent] = useState<number | null>(null);
  // Only this line's own events show the saved quantity again: its saved
  // quantity changed, or its own change failed. Another line's answer never
  // resets what is being typed here (design D4). No remount, so the field keeps
  // the focus.
  const [shown, setShown] = useState({ quantity: item.quantity, failures });
  if (shown.quantity !== item.quantity || shown.failures !== failures) {
    setShown({ quantity: item.quantity, failures });
    // A newer value of this line still waiting keeps its text until answered.
    const waiting =
      shown.failures === failures && sent !== null && sent !== item.quantity;
    if (!waiting) {
      setText(String(item.quantity));
      setInvalid(false);
      setSent(null);
    }
  }

  function commit() {
    const quantity = parseQuantity(text);
    if (quantity === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    // Compare with the last value asked for, so going back to the saved
    // quantity while a change waits is still sent.
    if (quantity === (sent ?? item.quantity)) return;
    setSent(quantity);
    onChange(quantity);
  }

  return (
    <li className="rounded-card-compact border-divider bg-surface grid min-w-0 gap-3 border p-4 sm:grid-cols-[minmax(0,1fr)_8rem_auto] sm:items-end">
      <div className="grid min-w-0 gap-1">
        <p className="flex flex-wrap gap-x-2 text-sm tabular-nums">
          <span className="font-semibold">{item.productCode}</span>
          <span className="text-text-secondary">{item.unit}</span>
          <span className="text-text-secondary">
            {reais(item.unitPriceCents)}
          </span>
        </p>
        <p className="wrap-anywhere">{item.description}</p>
        <p className="text-sm font-semibold tabular-nums">
          {reais(item.subtotalCents)}
        </p>
      </div>
      <Input
        label="Quantidade"
        labelDetail={`de ${item.productCode}`}
        inputMode="numeric"
        value={text}
        onChange={setText}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit();
          }
        }}
        error={invalid ? QUANTITY_RULE : undefined}
      />
      <Button
        variant="secondary"
        ariaLabel={`Remover ${item.productCode}`}
        onClick={onRemove}
      >
        <Trash2 aria-hidden="true" className="size-4 shrink-0" />
        Remover
      </Button>
    </li>
  );
}
