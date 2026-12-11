import { useState } from "react";

import { Button } from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { forwardFailure, NOTE_MAX_LENGTH } from "../lib/finance-messages";
import { useForwardToFinance } from "../queries/finance-queries";
import { NoteDialog } from "./note-dialog";

/**
 * "Encaminhar ao financeiro" on a credit-blocked order (F08, US-008): the
 * seller or the manager sends it to finance with a justification. On success
 * the order detail is read again and shows "Aguardando financeiro".
 */
export function ForwardToFinanceButton({
  sessionKey,
  orderId,
}: {
  sessionKey: string;
  orderId: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Encaminhar ao financeiro</Button>
      {open && (
        <ForwardDialog
          sessionKey={sessionKey}
          orderId={orderId}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function ForwardDialog({
  sessionKey,
  orderId,
  onClose,
}: {
  sessionKey: string;
  orderId: number;
  onClose: () => void;
}) {
  const client = useApiClient();
  const forward = useForwardToFinance(client, sessionKey, orderId);

  return (
    <NoteDialog
      title="Encaminhar ao financeiro"
      description="O financeiro decide se aprova o pedido acima do limite de crédito."
      label="Justificativa"
      emptyError="Escreva a justificativa."
      tooLongError={`A justificativa pode ter até ${String(NOTE_MAX_LENGTH)} caracteres.`}
      submitLabel="Encaminhar"
      busy={forward.isPending}
      failure={forward.isError ? forwardFailure(forward.error) : null}
      onSubmit={(justification) =>
        forward.mutate(justification, { onSuccess: onClose })
      }
      onClose={onClose}
    />
  );
}
