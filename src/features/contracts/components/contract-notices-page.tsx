import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";

import {
  Alert,
  Button,
  LoadingIndicator,
  StatusBadge,
  Toast,
} from "@/shared/components/workspace-controls";
import { DataTable } from "@/shared/components/workspace-records";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { ApiError } from "@/shared/lib/api/errors";

import {
  contractStatusLabel,
  contractStatusTone,
  formatCalendarDate,
} from "../lib/contract-view";
import {
  contractNoticeQueryOptions,
  useReloadContractNotices,
} from "../queries/contract-notice-queries";
import type { ContractNotice } from "../types/contract-notice";
import { HandleNoticeDialog } from "./handle-notice-dialog";

const LABEL = "Avisos de contrato";
const ALREADY_HANDLED = "Este aviso já foi tratado ou saiu da fila.";

/** The contracts whose renewal notice is due or overdue, and their handling (F22, US-022). */
export function ContractNoticesPage({ sessionKey }: { sessionKey: string }) {
  const client = useApiClient();
  const notices = useQuery(
    contractNoticeQueryOptions(client, sessionKey, true),
  );
  const reload = useReloadContractNotices(sessionKey);
  const heading = useRef<HTMLHeadingElement>(null);
  const [handling, setHandling] = useState<ContractNotice | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);

  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-heading text-2xl font-bold tracking-tight"
      >
        {LABEL}
      </h1>
      {confirmation && (
        <Toast onDismiss={() => setConfirmation(null)}>{confirmation}</Toast>
      )}
      {refused && <Alert tone="warning">{ALREADY_HANDLED}</Alert>}
      {notices.isPending ? (
        <LoadingIndicator label="Carregando avisos…" />
      ) : notices.error instanceof ApiError && notices.error.status === 403 ? (
        <Alert>Você não tem acesso a esta página</Alert>
      ) : notices.isError ? (
        <div className="grid justify-items-start gap-3">
          <Alert>Não foi possível carregar os avisos.</Alert>
          <Button variant="secondary" onClick={() => void notices.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : notices.data.length === 0 ? (
        <Alert tone="neutral">Nenhum contrato precisa de aviso agora.</Alert>
      ) : (
        <DataTable
          caption={LABEL}
          // Five columns with the action do not fit beside the portal menu
          // below 1280 px; the labelled cards serve those widths.
          tableFrom="xl"
          rows={notices.data}
          rowKey={(notice) => notice.contractId}
          columns={[
            {
              key: "customer",
              header: "Cliente",
              cell: (notice) => (
                <span className="font-semibold wrap-anywhere">
                  {notice.customerName}
                </span>
              ),
            },
            {
              key: "number",
              header: "Número",
              cell: (notice) => (
                <span className="whitespace-nowrap">{notice.number}</span>
              ),
            },
            {
              key: "deadline",
              header: "Data limite",
              cell: (notice) => (
                <span className="whitespace-nowrap">
                  {formatCalendarDate(notice.noticeDeadline)}
                </span>
              ),
            },
            {
              key: "status",
              header: "Situação",
              cell: (notice) => (
                <span className="whitespace-nowrap">
                  <StatusBadge
                    label={contractStatusLabel(notice)}
                    tone={contractStatusTone(notice.status)}
                  />
                </span>
              ),
            },
          ]}
          rowAction={(notice) => (
            <span className="whitespace-nowrap">
              <Button
                variant="secondary"
                ariaLabel={`Marcar como tratado o aviso do contrato ${notice.number}`}
                onClick={() => {
                  setRefused(false);
                  setHandling(notice);
                }}
              >
                Marcar como tratado
              </Button>
            </span>
          )}
        />
      )}
      {handling && (
        <HandleNoticeDialog
          sessionKey={sessionKey}
          notice={handling}
          onClose={() => setHandling(null)}
          onHandled={(text) => {
            setHandling(null);
            setConfirmation(text);
            heading.current?.focus();
          }}
          onRefused={() => {
            setHandling(null);
            setRefused(true);
            void reload();
          }}
        />
      )}
    </section>
  );
}
