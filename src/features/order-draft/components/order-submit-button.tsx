import { Button } from "@/shared/components/workspace-controls";

import type { OrderSubmission } from "../hooks/use-order-submission";

const SENDING_NOTICE =
  "Não feche nem recarregue: o envio continua e não cria pedido em dobro";

/** "Enviar ao ERP" with the sending notice (US-007). */
export function OrderSubmitButton({
  submission,
  disabled,
}: {
  submission: OrderSubmission;
  disabled: boolean;
}) {
  return (
    <div className="grid min-w-0 gap-2">
      <Button
        busy={submission.sending}
        disabled={disabled}
        onClick={submission.send}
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
