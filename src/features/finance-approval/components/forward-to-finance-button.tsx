import { useState } from "react";

import { Button } from "@/shared/components/workspace-controls";

import { useForwardOrder } from "../hooks/use-forward-order";
import { NOTE_MAX_LENGTH } from "../lib/finance-messages";
import { NoteDialog } from "./note-dialog";

/**
 * "Encaminhar ao financeiro" on a credit-blocked order (F08, US-008): the
 * seller or the manager sends it to finance with a justification. On success
 * the order detail is read again and shows "Aguardando financeiro".
 *
 * From the order builder (design D8), `prepare` runs first: the order is
 * forwarded only when it resolves true, and then the order detail opens.
 */
export function ForwardToFinanceButton({
  sessionKey,
  orderId,
  prepare,
}: {
  sessionKey: string;
  orderId: number;
  prepare?: () => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Encaminhar ao financeiro</Button>
      {open && (
        <ForwardDialog
          sessionKey={sessionKey}
          orderId={orderId}
          prepare={prepare}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function ForwardDialog({
  sessionKey,
  orderId,
  prepare,
  onClose,
}: {
  sessionKey: string;
  orderId: number;
  prepare?: () => Promise<boolean>;
  onClose: () => void;
}) {
  const forward = useForwardOrder(sessionKey, orderId, prepare, onClose);

  return (
    <NoteDialog
      title="Encaminhar ao financeiro"
      description="O financeiro decide se aprova o pedido acima do limite de crédito."
      label="Justificativa"
      emptyError="Escreva a justificativa."
      tooLongError={`A justificativa pode ter até ${String(NOTE_MAX_LENGTH)} caracteres.`}
      submitLabel="Encaminhar"
      busy={forward.busy}
      failure={forward.failure}
      onSubmit={forward.submit}
      onClose={onClose}
    />
  );
}
