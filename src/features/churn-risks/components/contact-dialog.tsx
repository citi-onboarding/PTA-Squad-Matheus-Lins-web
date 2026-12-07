import { useState } from "react";

import {
  Alert,
  Button,
  Modal,
  Textarea,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import {
  contactErrorMessage,
  NOTE_MAX_LENGTH,
  noteError,
} from "../lib/churn-risk-view";
import { useRecordContact } from "../queries/churn-risk-queries";
import type { ChurnContact } from "../types/churn-risk";

/**
 * "Marcar contato" (US-027): an optional note, checked against the API limit
 * before sending. A failure keeps the dialog and the typed note.
 */
export function ContactDialog({
  sessionKey,
  customerCode,
  onRecorded,
  onClose,
}: {
  /** The current session; the listings of this session are asked again after a contact. */
  sessionKey: string;
  customerCode: string;
  onRecorded: (contact: ChurnContact) => void;
  onClose: () => void;
}) {
  const client = useApiClient();
  const record = useRecordContact(client, sessionKey);
  const [note, setNote] = useState("");
  const [tooLong, setTooLong] = useState<string>();

  return (
    <Modal title="Marcar contato" onClose={onClose}>
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const error = noteError(note);
          setTooLong(error);
          if (error) return;
          record.mutate(
            { customerCode, note },
            { onSuccess: (contact) => onRecorded(contact) },
          );
        }}
      >
        <Textarea
          label="Nota (opcional)"
          hint={`Até ${String(NOTE_MAX_LENGTH)} caracteres.`}
          value={note}
          onChange={setNote}
          limit={NOTE_MAX_LENGTH}
          error={tooLong}
        />
        {record.isError && <Alert>{contactErrorMessage(record.error)}</Alert>}
        <Button type="submit" busy={record.isPending}>
          Registrar contato
        </Button>
      </form>
    </Modal>
  );
}
