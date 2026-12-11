import { useApiClient } from "@/shared/lib/api/api-client-context";

import { NOTE_MAX_LENGTH, refusalFailure } from "../lib/finance-messages";
import { useRefuseOrder } from "../queries/finance-queries";
import { NoteDialog } from "./note-dialog";

/** "Recusar" on a queue order: a required reason; REJECTED is final (F08). */
export function RefuseOrderDialog({
  sessionKey,
  orderId,
  onRefused,
  onClose,
}: {
  sessionKey: string;
  orderId: number;
  onRefused: () => void;
  onClose: () => void;
}) {
  const client = useApiClient();
  const refusal = useRefuseOrder(client, sessionKey, orderId);
  return (
    <NoteDialog
      title={`Recusar pedido #${String(orderId)}`}
      description="O pedido recusado não pode ser enviado ao ERP. O vendedor verá o motivo."
      label="Motivo da recusa"
      emptyError="Escreva o motivo da recusa."
      tooLongError={`O motivo pode ter até ${String(NOTE_MAX_LENGTH)} caracteres.`}
      submitLabel="Confirmar recusa"
      busy={refusal.isPending}
      failure={refusal.isError ? refusalFailure(refusal.error) : null}
      onSubmit={(reason) => refusal.mutate(reason, { onSuccess: onRefused })}
      onClose={onClose}
    />
  );
}
