import { useState } from "react";

import {
  Alert,
  Button,
  Modal,
  Textarea,
} from "@/shared/components/workspace-controls";

import { NOTE_MAX_LENGTH } from "../lib/finance-messages";

/**
 * A dialog that asks for a required note (the forward justification or the
 * refusal reason, F08): 1 to 500 characters after trimming, checked before
 * anything is sent.
 */
export function NoteDialog({
  title,
  description,
  label,
  emptyError,
  tooLongError,
  submitLabel,
  busy,
  failure,
  onSubmit,
  onClose,
}: {
  title: string;
  description: string;
  label: string;
  emptyError: string;
  tooLongError: string;
  submitLabel: string;
  busy: boolean;
  /** The Portuguese message of the last failed request, if any. */
  failure: string | null;
  onSubmit: (note: string) => void;
  onClose: () => void;
}) {
  const [note, setNote] = useState("");
  const [checked, setChecked] = useState(false);
  const trimmed = note.trim();
  const problem =
    trimmed === ""
      ? emptyError
      : trimmed.length > NOTE_MAX_LENGTH
        ? tooLongError
        : null;

  return (
    <Modal title={title} description={description} onClose={onClose}>
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setChecked(true);
          if (problem === null) onSubmit(trimmed);
        }}
      >
        <Textarea
          label={label}
          hint={`Obrigatório, até ${String(NOTE_MAX_LENGTH)} caracteres.`}
          value={note}
          onChange={setNote}
          limit={NOTE_MAX_LENGTH}
          error={checked ? (problem ?? undefined) : undefined}
        />
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" busy={busy}>
          {submitLabel}
        </Button>
      </form>
    </Modal>
  );
}
