import { useId, useState } from "react";
import type { FormEvent } from "react";

import { Alert, Button } from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { triageErrorMessage } from "../lib/triage-messages";
import { fileProblem } from "../lib/triage-view";
import { useUploadDocument } from "../queries/document-queries";
import { sectionTitle, surface } from "./triage-styles";

/** Chooses and sends one PDF of at most 10 MB (F18, US-018). */
export function UploadForm({
  sessionKey,
  onUploaded,
}: {
  sessionKey: string;
  onUploaded: (id: number) => void;
}) {
  const client = useApiClient();
  const upload = useUploadDocument(client, sessionKey);
  const [file, setFile] = useState<File>();
  const [problem, setProblem] = useState<string>();
  const inputId = useId();
  const titleId = useId();

  function choose(chosen: File | undefined) {
    upload.reset();
    setFile(chosen);
    setProblem(chosen ? (fileProblem(chosen) ?? undefined) : undefined);
  }

  function send(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setProblem("Escolha um arquivo PDF.");
      return;
    }
    const found = fileProblem(file);
    setProblem(found ?? undefined);
    if (found) return;
    upload.mutate(file, { onSuccess: (created) => onUploaded(created.id) });
  }

  const message =
    problem ??
    (upload.isError ? triageErrorMessage("upload", upload.error) : undefined);

  return (
    <form
      aria-labelledby={titleId}
      className={surface}
      onSubmit={send}
      noValidate
    >
      <h2 id={titleId} className={sectionTitle}>
        Enviar documento
      </h2>
      <p className="text-text-secondary text-sm">
        Um PDF de pedido ou contrato, de até 10 MB. A triagem lê o documento e
        nada é salvo sem a sua confirmação.
      </p>
      <div className="grid gap-2">
        <label
          htmlFor={inputId}
          className="text-text-secondary text-sm font-semibold"
        >
          Arquivo PDF
        </label>
        <input
          id={inputId}
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => choose(event.target.files?.[0])}
          className="rounded-control-v2 border-control-border bg-canvas/65 file:rounded-control-v2 file:bg-primary-tint file:text-primary min-h-11 w-full min-w-0 border p-2 text-sm file:me-3 file:border-0 file:px-3 file:py-1.5 file:font-semibold"
        />
      </div>
      {message && <Alert>{message}</Alert>}
      <div>
        <Button type="submit" busy={upload.isPending}>
          Enviar
        </Button>
      </div>
    </form>
  );
}
