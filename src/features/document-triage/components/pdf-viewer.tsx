import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import {
  Alert,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { documentFileQueryOptions } from "../queries/document-queries";
import { sectionTitle, surface } from "./surface";

const linkClassName =
  "text-primary font-semibold underline underline-offset-4 min-h-11 inline-flex items-center";

/** An object URL for the file, revoked when it changes or leaves (D2). */
function useObjectUrl(file: Blob | undefined) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!file) return;
    const next = URL.createObjectURL(file);
    // The URL is an external resource held by this effect: created here and
    // revoked by its cleanup, so a URL made in render would leak or be revoked
    // early under StrictMode.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- see above.
    setUrl(next);
    return () => {
      URL.revokeObjectURL(next);
      setUrl(undefined);
    };
  }, [file]);
  return url;
}

/**
 * The PDF, read with the session and shown by the browser's own viewer;
 * "Abrir PDF em nova aba" covers browsers without one (F18, design D2).
 */
export function PdfViewer({
  sessionKey,
  id,
  fileName,
}: {
  sessionKey: string;
  id: number;
  fileName: string;
}) {
  const client = useApiClient();
  const file = useQuery(documentFileQueryOptions(client, sessionKey, id));
  const url = useObjectUrl(file.data);

  return (
    <section aria-label="PDF do documento" className={`${surface} self-start`}>
      <h2 className={sectionTitle}>Documento</h2>
      {file.isError ? (
        <Alert>Não foi possível carregar o PDF.</Alert>
      ) : !url ? (
        <LoadingIndicator label="Carregando PDF…" />
      ) : (
        <>
          <object
            data={url}
            type="application/pdf"
            aria-label={`PDF ${fileName}`}
            className="rounded-control-v2 border-hairline h-[70vh] min-h-96 w-full border bg-white"
          >
            <p className="text-text-secondary p-4 text-sm">
              Este navegador não mostra o PDF aqui.
            </p>
          </object>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className={linkClassName}
          >
            Abrir PDF em nova aba
          </a>
        </>
      )}
    </section>
  );
}
