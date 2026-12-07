import { useState } from "react";

import {
  Button,
  Modal,
  StatusBadge,
} from "@/shared/components/workspace-controls";
import { recordStyles } from "@/shared/components/record-styles";

import { TREATMENT_LABELS, TREATMENT_TONES } from "../lib/history-load-labels";
import type {
  HistoryLoadIssue,
  HistoryLoadIssues,
} from "../types/history-load";

type IssueListProps = {
  issues: HistoryLoadIssues;
  fileNames: Partial<Record<HistoryLoadIssue["file"], string>>;
  onPage: (page: number) => void;
};

/**
 * The issues in the API order (pending first), one list that reads as table
 * rows on a wide screen and as cards on a phone, with the pages (F12).
 */
export function IssueList({ issues, fileNames, onPage }: IssueListProps) {
  const [open, setOpen] = useState<HistoryLoadIssue | null>(null);
  const pages = Math.max(1, Math.ceil(issues.total / issues.pageSize));
  const fileName = (issue: HistoryLoadIssue) =>
    fileNames[issue.file] ?? issue.file;

  return (
    <div className="grid min-w-0 gap-3">
      <ul aria-label="Problemas da carga" className="grid gap-2">
        {issues.items.map((issue) => (
          <li
            key={issue.id}
            className={`${recordStyles.card} md:grid-cols-[minmax(0,10rem)_5rem_minmax(0,1fr)_auto_auto] md:items-center`}
          >
            <span className="min-w-0 text-sm break-words">
              {fileName(issue)}
            </span>
            <span className="text-sm tabular-nums">
              Linha {issue.rowNumber}
            </span>
            <span className="min-w-0 text-sm break-words">
              {issue.reasonLabel}
            </span>
            <span>
              <StatusBadge
                label={TREATMENT_LABELS[issue.treatment]}
                tone={TREATMENT_TONES[issue.treatment]}
              />
            </span>
            <Button
              variant="secondary"
              ariaLabel={`Abrir linha ${String(issue.rowNumber)} de ${fileName(issue)}`}
              onClick={() => setOpen(issue)}
            >
              Abrir
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={issues.page <= 1}
          onClick={() => onPage(issues.page - 1)}
        >
          Anterior
        </Button>
        <span className="text-text-secondary text-sm">
          Página {issues.page} de {pages}
        </span>
        <Button
          variant="secondary"
          disabled={issues.page >= pages}
          onClick={() => onPage(issues.page + 1)}
        >
          Próxima
        </Button>
      </div>
      {open && (
        <Modal
          title={`Linha ${String(open.rowNumber)} de ${fileName(open)}`}
          onClose={() => setOpen(null)}
        >
          <dl className="grid gap-3 text-sm">
            <Field label="Motivo" value={open.reasonLabel} />
            <Field
              label="Tratamento"
              value={TREATMENT_LABELS[open.treatment]}
            />
            <Field label="Valor original" value={open.originalValue} />
            <Field label="Valor corrigido" value={open.correctedValue} />
          </dl>
        </Modal>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-text-secondary font-semibold">{label}</dt>
      <dd className="break-words">{value ?? "Não registrado"}</dd>
    </div>
  );
}
