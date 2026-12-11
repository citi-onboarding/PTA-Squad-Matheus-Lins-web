import { useId } from "react";

import { Button, StatusBadge } from "@/shared/components/workspace-controls";
import { recordStyles } from "@/shared/components/record-styles";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDateTime } from "@/shared/lib/format-recife";

import {
  formatCount,
  formatRunResult,
  TREATMENT_LABELS,
  TREATMENT_TONES,
} from "../lib/history-load-labels";
import type {
  FileReport,
  HistoryLoadFile,
  IssueTreatment,
} from "../types/history-load";

const COUNTS = [
  ["read", "Lidas"],
  ["loaded", "Carregadas"],
  ["corrected", "Corrigidas"],
  ["discarded", "Descartadas"],
  ["pending", "Pendentes"],
] as const;

type FileBlockProps = {
  report: FileReport;
  /** Filters the issue list by this file, treatment, and reason. */
  onChooseProblem: (problem: {
    file: HistoryLoadFile;
    treatment: IssueTreatment;
    reason: string;
  }) => void;
};

/** One spreadsheet: its latest load, counts, and problems by kind (F12). */
export function FileBlock({ report, onChooseProblem }: FileBlockProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={`${recordStyles.card} content-start gap-4 p-4`}
    >
      <div className="grid gap-1">
        <h2
          id={headingId}
          className="font-heading text-lg font-bold break-words"
        >
          {report.fileName}
        </h2>
        <p className="text-text-secondary text-sm">
          Última carga em{" "}
          {formatRecifeDateTime(parseAbsolute(report.startedAt))}
          {` · ${formatRunResult(report.result)}`}
        </p>
      </div>
      <dl className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-3">
        {COUNTS.map(([key, label]) => (
          <div key={key} className="grid gap-0.5">
            <dt className="text-text-secondary text-xs font-semibold">
              {label}
            </dt>
            <dd className="font-heading text-xl font-bold tabular-nums">
              {formatCount(report[key])}
            </dd>
          </div>
        ))}
      </dl>
      {report.byProblem.length === 0 ? (
        <p className="text-text-secondary text-sm">Nenhum problema.</p>
      ) : (
        <ul
          aria-label={`Problemas de ${report.fileName}`}
          className="grid gap-2"
        >
          {report.byProblem.map((problem) => (
            <li
              key={`${problem.treatment}-${problem.reason}`}
              className="border-hairline grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t pt-2"
            >
              <span className="min-w-0 text-sm break-words">
                {problem.reasonLabel}
              </span>
              <span className="text-right font-semibold tabular-nums">
                {formatCount(problem.count)}
              </span>
              <span>
                <StatusBadge
                  label={TREATMENT_LABELS[problem.treatment]}
                  tone={TREATMENT_TONES[problem.treatment]}
                />
              </span>
              <span className="justify-self-end">
                <Button
                  variant="tertiary"
                  ariaLabel={`Ver ${problem.reasonLabel}`}
                  onClick={() =>
                    onChooseProblem({
                      file: report.file,
                      treatment: problem.treatment,
                      reason: problem.reason,
                    })
                  }
                >
                  Ver
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
