import { useState } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import { ReceivedDocumentsPage } from "@/features/document-forwarding/components/received-documents-page";
import { PdfViewer } from "@/features/document-triage/components/pdf-viewer";
import { Button } from "@/shared/components/workspace-controls";

// Renders inside RequireRole("received-documents"), so the session is
// loaded. The session token keys the inbox cache (RN-08).

/** `/documentos/recebidos`: the documents forwarded to finance or the manager. */
export function ReceivedDocumentsRoute() {
  const { token } = useSession();
  if (!token) return null;
  return (
    <ReceivedDocumentsPage
      sessionKey={token}
      pdfAction={(item) => (
        <ReceivedDocumentPdf
          sessionKey={token}
          id={item.id}
          fileName={item.fileName}
        />
      )}
    />
  );
}

/**
 * Task #44 (F24, US-024): "Abrir PDF" shows the triage PDF viewer (#20) under
 * the received document; the API decides who may read the file.
 */
function ReceivedDocumentPdf({
  sessionKey,
  id,
  fileName,
}: {
  sessionKey: string;
  id: number;
  fileName: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid min-w-0 justify-items-start gap-3">
      <Button
        variant="secondary"
        ariaExpanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Fechar PDF" : "Abrir PDF"}
      </Button>
      {open && (
        <div className="w-full min-w-0">
          <PdfViewer sessionKey={sessionKey} id={id} fileName={fileName} />
        </div>
      )}
    </div>
  );
}
