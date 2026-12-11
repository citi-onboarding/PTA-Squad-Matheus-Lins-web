import { useId, useState } from "react";

import {
  Alert,
  Button,
  Textarea,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import {
  destinationLabels,
  forwardedText,
  forwardErrorMessage,
  isConflict,
  NOTE_MAX_LENGTH,
  noteError,
} from "../lib/document-forward-view";
import { useForwardDocument } from "../queries/document-forward-queries";
import type {
  DocumentForwarded,
  ForwardDestination,
  OtherDocument,
} from "../types/document-forward";

const DESTINATIONS: ForwardDestination[] = ["FINANCE", "MANAGER"];

/**
 * The out-of-standard block of an OTHER document (US-024): the triage
 * summary, the suggested destination preselected, an optional note, and
 * "Encaminhar"; once forwarded, to whom, by whom, and when.
 */
export function ForwardBlock({
  documentId,
  other,
  onForwarded,
}: {
  documentId: number;
  other: OtherDocument;
  /** Called after a forward or a conflict, so the host reads the document again. */
  onForwarded?: () => void;
}) {
  const client = useApiClient();
  const forward = useForwardDocument(client, documentId);
  const titleId = useId();
  const [to, setTo] = useState<ForwardDestination | undefined>(
    other.suggestion?.to,
  );
  const [note, setNote] = useState("");
  const [fieldError, setFieldError] = useState<{
    destination?: string;
    note?: string;
  }>({});
  const [done, setDone] = useState<DocumentForwarded>();
  const forwarded = other.forwarded ?? done;

  return (
    <section
      aria-labelledby={titleId}
      className="border-hairline grid min-w-0 gap-4 rounded-2xl border p-4"
    >
      <h2 id={titleId} className="font-heading text-lg font-bold">
        Documento fora do padrão
      </h2>
      <p className="wrap-anywhere">{other.summary}</p>
      {forwarded ? (
        <>
          {/* After a 409 the reread document hides the form; say why (2026-12-10). */}
          {forward.isError && isConflict(forward.error) && (
            <Alert>{forwardErrorMessage(forward.error)}</Alert>
          )}
          <p role="status" className="font-semibold wrap-anywhere">
            {forwardedText(forwarded)}
          </p>
        </>
      ) : (
        <form
          className="grid min-w-0 gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const errors = {
              destination: to ? undefined : "Escolha o destino.",
              note: noteError(note),
            };
            setFieldError(errors);
            if (!to || errors.note) return;
            forward.mutate(
              { to, note },
              {
                onSuccess: (result) => {
                  setDone(result);
                  onForwarded?.();
                },
                onError: (error) => {
                  if (isConflict(error)) onForwarded?.();
                },
              },
            );
          }}
        >
          <fieldset className="grid min-w-0 gap-2">
            <legend className="text-text-secondary mb-2 text-sm font-semibold">
              Destino
            </legend>
            <div className="flex flex-wrap gap-3">
              {DESTINATIONS.map((destination) => (
                <label
                  key={destination}
                  className="rounded-control-v2 border-control-border flex min-h-11 items-center gap-2 border px-3"
                >
                  <input
                    type="radio"
                    name={`${titleId}-destination`}
                    value={destination}
                    checked={to === destination}
                    onChange={() => setTo(destination)}
                    className="accent-primary size-4"
                  />
                  {destinationLabels[destination]}
                </label>
              ))}
            </div>
            {other.suggestion && (
              <p className="text-text-secondary text-sm wrap-anywhere">
                Sugestão: {destinationLabels[other.suggestion.to]}.{" "}
                {other.suggestion.reason}
              </p>
            )}
            {fieldError.destination && <Alert>{fieldError.destination}</Alert>}
          </fieldset>
          <Textarea
            label="Nota (opcional)"
            hint={`Até ${String(NOTE_MAX_LENGTH)} caracteres.`}
            value={note}
            onChange={setNote}
            limit={NOTE_MAX_LENGTH}
            error={fieldError.note}
          />
          {forward.isError && (
            <Alert>{forwardErrorMessage(forward.error)}</Alert>
          )}
          <div>
            <Button type="submit" busy={forward.isPending}>
              Encaminhar
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
