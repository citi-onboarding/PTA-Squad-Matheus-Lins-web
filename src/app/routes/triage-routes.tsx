import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { ForwardBlock } from "@/features/document-forwarding/components/forward-block";
import { otherDocumentSchema } from "@/features/document-forwarding/types/document-forward";
import {
  DocumentDetailPage,
  DocumentNotFound,
} from "@/features/document-triage/components/document-detail-page";
import { TriagePage } from "@/features/document-triage/components/triage-page";
import type { DocumentDetail } from "@/features/document-triage/types/document";

// Both routes render inside RequireRole("triage"), so the session is loaded.
// The session token keys the documents cache (RN-08).

/** `/triagem`: upload a PDF and list the documents (F18, US-018). */
export function TriageRoute() {
  const navigate = useNavigate();
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  return (
    <TriagePage
      sessionKey={token}
      onUploaded={(id) => void navigate(`/triagem/${id}`)}
    />
  );
}

/** The F24 `other` block, or null when it is missing or invalid. */
const otherOf = otherDocumentSchema.nullable().catch(null);

/**
 * The F24 forward block of an OTHER document (US-024). It joins the triage
 * here because features never import each other (design D12); the key starts
 * each document from its own suggestion.
 */
function forwardBlockOf(
  document: DocumentDetail,
  refresh: () => void,
): ReactNode {
  const other = otherOf.parse(document.other ?? null);
  return other ? (
    <ForwardBlock
      key={document.id}
      documentId={document.id}
      other={other}
      onForwarded={refresh}
    />
  ) : null;
}

/** `/triagem/:id`: the PDF next to the triage result (F18–F20, F24). */
export function DocumentRoute() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  // Only a positive whole number can be a document: no request otherwise.
  if (!/^[1-9]\d*$/.test(id)) return <DocumentNotFound />;
  return (
    <DocumentDetailPage
      key={id}
      sessionKey={token}
      id={Number(id)}
      // Saving contracts is the manager's (F20 task decision, RN-08).
      canSaveContract={user.role === "MANAGER"}
      // The new-order screen opens the Draft (design D8).
      onOrderOpened={(orderId) => void navigate(`/pedidos/${orderId}`)}
      renderOther={forwardBlockOf}
    />
  );
}
