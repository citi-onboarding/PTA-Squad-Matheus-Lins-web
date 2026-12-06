import { useId, useState } from "react";

import { Button, StatusBadge } from "@/shared/components/workspace-controls";
import { Card } from "@/shared/components/workspace-records";

import {
  bandView,
  calculatedText,
  contactConfirmation,
} from "../lib/churn-risk-view";
import type { ChurnBand } from "../types/churn-risk";
import { ContactDialog } from "./contact-dialog";

/**
 * The customer's latest churn risk in the customer record (US-004), with
 * "Marcar contato" for the portfolio's seller (US-027). The confirmation lives
 * only while the record is open: the detail does not return the last contact.
 */
export function CustomerRiskBlock({
  sessionKey,
  customerCode,
  risk,
  canRecordContact,
}: {
  /** The current session; the list of this session is asked again after a contact. */
  sessionKey: string;
  customerCode: string;
  risk: { band: ChurnBand; mainReason: string; calculatedAt: string };
  /** Whether the user's role marks contacts from the record (seller). */
  canRecordContact: boolean;
}) {
  const titleId = useId();
  const [contacting, setContacting] = useState(false);
  const [recordedAt, setRecordedAt] = useState<string>();

  return (
    <section aria-labelledby={titleId} className="min-w-0">
      <Card>
        <div className="grid min-w-0 gap-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h2 id={titleId} className="font-heading text-lg font-semibold">
              Risco de deixar de comprar
            </h2>
            <StatusBadge {...bandView(risk.band)} />
          </div>
          <p className="max-w-prose font-semibold wrap-anywhere">
            {risk.mainReason}
          </p>
          <p className="text-text-secondary text-sm">
            {calculatedText(risk.calculatedAt)}
          </p>
          {canRecordContact && (
            <div className="grid justify-items-start gap-2">
              <Button variant="secondary" onClick={() => setContacting(true)}>
                Marcar contato
              </Button>
              <p role="status" className="text-success text-sm">
                {recordedAt && contactConfirmation(recordedAt)}
              </p>
            </div>
          )}
        </div>
      </Card>
      {contacting && (
        <ContactDialog
          sessionKey={sessionKey}
          customerCode={customerCode}
          onRecorded={(contact) => {
            setRecordedAt(contact.contactedAt);
            setContacting(false);
          }}
          onClose={() => setContacting(false)}
        />
      )}
    </section>
  );
}
