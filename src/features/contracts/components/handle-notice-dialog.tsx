import { useState } from "react";

import {
  Alert,
  Button,
  Modal,
  Textarea,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { ApiError } from "@/shared/lib/api/errors";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDate } from "@/shared/lib/format-recife";

import { useHandleContractNotice } from "../queries/contract-notice-queries";
import { NOTICE_NOTE_MAX_LENGTH } from "../types/contract-notice";
import type { ContractNotice } from "../types/contract-notice";

/** "Marcar aviso como tratado": an optional note, checked before sending (design D3). */
export function HandleNoticeDialog({
  sessionKey,
  notice,
  onClose,
  onHandled,
  onRefused,
}: {
  sessionKey: string;
  notice: ContractNotice;
  onClose: () => void;
  onHandled: (confirmation: string) => void;
  onRefused: () => void;
}) {
  const client = useApiClient();
  const handle = useHandleContractNotice(client, sessionKey);
  const [note, setNote] = useState("");
  const tooLong = note.length > NOTICE_NOTE_MAX_LENGTH;

  return (
    <Modal
      title="Marcar aviso como tratado"
      description={`Contrato ${notice.number}, ${notice.customerName}.`}
      onClose={onClose}
    >
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (tooLong) return;
          handle.mutate(
            { contractId: notice.contractId, note },
            {
              onSuccess: ({ handledBy, handledAt }) =>
                onHandled(
                  `Aviso do contrato ${notice.number} tratado por ${handledBy.name} em ${formatRecifeDate(parseAbsolute(handledAt))}`,
                ),
              onError: (error) => {
                if (error instanceof ApiError && error.status === 409)
                  onRefused();
              },
            },
          );
        }}
      >
        <Textarea
          label="Nota (opcional)"
          hint={`Até ${String(NOTICE_NOTE_MAX_LENGTH)} caracteres.`}
          value={note}
          onChange={setNote}
          limit={NOTICE_NOTE_MAX_LENGTH}
          error={
            tooLong
              ? `A nota pode ter até ${String(NOTICE_NOTE_MAX_LENGTH)} caracteres.`
              : undefined
          }
        />
        {handle.isError &&
          !(
            handle.error instanceof ApiError && handle.error.status === 409
          ) && <Alert>Não foi possível marcar o aviso. Tente novamente.</Alert>}
        <Button type="submit" busy={handle.isPending} disabled={tooLong}>
          Confirmar
        </Button>
      </form>
    </Modal>
  );
}
