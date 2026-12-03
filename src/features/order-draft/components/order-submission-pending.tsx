import { Alert, Button } from "@/shared/components/workspace-controls";

import type { OrderSubmission } from "../hooks/use-order-submission";
import {
  STUCK_WARNING,
  SUBMIT_ERROR_MESSAGE,
} from "../lib/submission-messages";

/**
 * An order whose submission is uncertain (SUBMITTING or SUBMIT_ERROR). It is
 * only read on opening; nothing is sent without a click (design decision 1).
 */
export function OrderSubmissionPending({
  orderId,
  status,
  submission,
}: {
  orderId: number;
  status: "SUBMITTING" | "SUBMIT_ERROR";
  submission: OrderSubmission;
}) {
  const stuck = status === "SUBMITTING" || submission.stuck;
  return (
    <section className="mx-auto grid w-full max-w-xl min-w-0 justify-items-start gap-3">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Pedido #{orderId}
      </h1>
      {status === "SUBMITTING" ? (
        <p role="status" className="font-semibold">
          Enviando ao ERP…
        </p>
      ) : (
        <Alert>{SUBMIT_ERROR_MESSAGE}</Alert>
      )}
      {stuck && <Alert tone="warning">{STUCK_WARNING}</Alert>}
      {status === "SUBMIT_ERROR" && (
        <Button busy={submission.sending} onClick={submission.retry}>
          Tentar de novo
        </Button>
      )}
    </section>
  );
}
