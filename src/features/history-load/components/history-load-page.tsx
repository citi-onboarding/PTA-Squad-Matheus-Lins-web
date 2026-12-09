import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import {
  Alert,
  Button,
  LoadingIndicator,
  Select,
} from "@/shared/components/workspace-controls";
import type { SelectOption } from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { ApiError } from "@/shared/lib/api/errors";

import { TREATMENT_LABELS } from "../lib/history-load-labels";
import {
  historyLoadIssuesQueryOptions,
  historyLoadReportQueryOptions,
} from "../queries/history-load-queries";
import {
  ISSUE_TREATMENTS,
  isHistoryLoadFile,
  isIssueTreatment,
} from "../types/history-load";
import type { HistoryLoadReport, IssueFilter } from "../types/history-load";
import { FileBlock } from "./file-block";
import { IssueList } from "./issue-list";

type HistoryLoadPageProps = {
  /** The current session; the report is cached per session (RN-16). */
  sessionKey: string;
  /** The list filters kept in the page address. */
  filter: IssueFilter;
  onFilterChange: (filter: IssueFilter) => void;
};

/** "Carga do histórico" for the administrator (F12, US-012). */
export function HistoryLoadPage({
  sessionKey,
  filter,
  onFilterChange,
}: HistoryLoadPageProps) {
  const client = useApiClient();
  const report = useQuery(historyLoadReportQueryOptions(client, sessionKey));
  const hasLoad = (report.data?.files.length ?? 0) > 0;
  const issues = useQuery({
    ...historyLoadIssuesQueryOptions(client, sessionKey, filter),
    enabled: hasLoad,
  });

  if (report.error instanceof ApiError && report.error.status === 403)
    return (
      <PageFrame>
        <Alert>Você não tem acesso a esta página</Alert>
      </PageFrame>
    );
  if (report.isPending)
    return (
      <PageFrame>
        <LoadingIndicator label="Carregando o relatório da carga…" />
      </PageFrame>
    );
  if (report.isError)
    return (
      <PageFrame>
        <RetryAlert
          message="Não foi possível carregar o relatório."
          onRetry={() => void report.refetch()}
        />
      </PageFrame>
    );
  if (!hasLoad)
    return (
      <PageFrame>
        <Alert tone="neutral">A carga do histórico ainda não rodou</Alert>
        <p className="text-text-secondary text-sm">
          Para rodar, use no back-end o comando{" "}
          <code className="text-text font-mono">pnpm load:history</code>.
        </p>
      </PageFrame>
    );

  const fileNames = Object.fromEntries(
    report.data.files.map((file) => [file.file, file.fileName]),
  );
  const change = (next: Partial<IssueFilter>) =>
    onFilterChange({ ...filter, ...next, page: next.page ?? 1 });

  return (
    <PageFrame>
      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        {report.data.files.map((file) => (
          <FileBlock
            key={file.file}
            report={file}
            onChooseProblem={(problem) => change(problem)}
          />
        ))}
      </div>
      <section aria-labelledby="history-load-issues" className="grid gap-4">
        <h2 id="history-load-issues" className="font-heading text-lg font-bold">
          Pendências e problemas
        </h2>
        <div className="grid min-w-0 gap-3 sm:grid-cols-3">
          <Select
            label="Arquivo"
            value={filter.file ?? ""}
            options={[
              { value: "", label: "Todos" },
              ...report.data.files.map((file) => ({
                value: file.file,
                label: file.fileName,
              })),
            ]}
            onChange={(value) =>
              change({ file: isHistoryLoadFile(value) ? value : undefined })
            }
          />
          <Select
            label="Tratamento"
            value={filter.treatment ?? ""}
            options={[
              { value: "", label: "Todos" },
              ...ISSUE_TREATMENTS.map((treatment) => ({
                value: treatment,
                label: TREATMENT_LABELS[treatment],
              })),
            ]}
            onChange={(value) =>
              change({
                treatment: isIssueTreatment(value) ? value : undefined,
              })
            }
          />
          <Select
            label="Motivo"
            value={filter.reason ?? ""}
            options={reasonOptions(report.data, filter.reason)}
            onChange={(value) => change({ reason: value || undefined })}
          />
        </div>
        {issues.isPending ? (
          <LoadingIndicator label="Carregando os problemas…" />
        ) : issues.isError ? (
          <RetryAlert
            message="Não foi possível carregar os problemas."
            onRetry={() => void issues.refetch()}
          />
        ) : issues.data.items.length === 0 ? (
          <Alert tone="neutral">Nenhum problema com esses filtros</Alert>
        ) : (
          <IssueList
            issues={issues.data}
            fileNames={fileNames}
            onPage={(page) => change({ page })}
          />
        )}
      </section>
    </PageFrame>
  );
}

/** The reasons present in the report, plus the chosen one. */
function reasonOptions(
  report: HistoryLoadReport,
  chosen: string | undefined,
): SelectOption[] {
  const labels = new Map<string, string>();
  for (const file of report.files)
    for (const problem of file.byProblem)
      labels.set(problem.reason, problem.reasonLabel);
  if (chosen && !labels.has(chosen)) labels.set(chosen, chosen);
  return [
    { value: "", label: "Todos" },
    ...[...labels]
      .sort(([, a], [, b]) => a.localeCompare(b, "pt-BR"))
      .map(([value, label]) => ({ value, label })),
  ];
}

/** A failed request with "Tentar de novo". */
function RetryAlert({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="grid justify-items-start gap-3">
      <Alert>{message}</Alert>
      <Button variant="secondary" onClick={onRetry}>
        Tentar de novo
      </Button>
    </div>
  );
}

function PageFrame({ children }: { children: ReactNode }) {
  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Carga do histórico
      </h1>
      {children}
    </section>
  );
}
