import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Button,
  Modal,
  Textarea,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { useCancelOrder } from "../queries/order-queries";

/** The reason the API accepts (task #38). */
const CANCEL_REASON_MAX_LENGTH = 500;

/**
 * "Cancelar pedido" and its confirmation (task #38, RN-12): an optional reason,
 * checked before sending; on success, the order detail (design D1).
 */
export function CancelOrderButton({
  sessionKey,
  orderId,
}: {
  sessionKey: string;
  orderId: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Cancelar pedido
      </Button>
      {open && (
        <CancelOrderDialog
          sessionKey={sessionKey}
          orderId={orderId}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function CancelOrderDialog({
  sessionKey,
  orderId,
  onClose,
}: {
  sessionKey: string;
  orderId: number;
  onClose: () => void;
}) {
  const client = useApiClient();
  const navigate = useNavigate();
  const cancel = useCancelOrder(client, sessionKey, orderId);
  const [reason, setReason] = useState("");
  const [checked, setChecked] = useState(false);
  const tooLong = reason.length > CANCEL_REASON_MAX_LENGTH;

  return (
    <Modal
      title="Cancelar pedido"
      description="Cancelar este pedido? Ele não poderá ser enviado depois."
      onClose={onClose}
    >
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setChecked(true);
          if (tooLong) return;
          cancel.mutate(reason.trim(), {
            onSuccess: () => {
              onClose();
              void navigate(`/pedidos/${String(orderId)}/detalhes`);
            },
          });
        }}
      >
        <Textarea
          label="Motivo (opcional)"
          hint={`Até ${String(CANCEL_REASON_MAX_LENGTH)} caracteres.`}
          value={reason}
          onChange={setReason}
          limit={CANCEL_REASON_MAX_LENGTH}
          error={
            checked && tooLong
              ? `O motivo pode ter até ${String(CANCEL_REASON_MAX_LENGTH)} caracteres.`
              : undefined
          }
        />
        {cancel.isError && (
          <Alert>Não foi possível cancelar o pedido. Tente novamente.</Alert>
        )}
        <Button type="submit" busy={cancel.isPending}>
          Confirmar cancelamento
        </Button>
      </form>
    </Modal>
  );
}
