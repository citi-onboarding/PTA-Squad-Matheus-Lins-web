import { Button } from "@/shared/components/workspace-controls";

import type { OrderSubmission } from "../hooks/use-order-submission";

const SENDING_NOTICE =
  "Não feche nem recarregue: o envio continua e não cria pedido em dobro";

/**
 * "Enviar ao ERP" with the sending notice (US-007). `onSend` waits for the
 * item changes still saving before it sends; meanwhile the button is busy.
 */
export function OrderSubmitButton({
  submission,
  waiting,
  onSend,
  disabled,
}: {
  submission: OrderSubmission;
  waiting: boolean;
  onSend: () => void;
  disabled: boolean;
}) {
  return (
    <div className="grid min-w-0 gap-2">
      <Button
        busy={submission.sending || waiting}
        disabled={disabled}
        onClick={onSend}
      >
        {submission.sending ? "Enviando ao ERP…" : "Enviar ao ERP"}
      </Button>
      {submission.sending && (
        <p role="status" className="text-text-secondary text-sm">
          {SENDING_NOTICE}
        </p>
      )}
    </div>
  );
}
