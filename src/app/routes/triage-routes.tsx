import { useNavigate, useParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import {
  DocumentDetailPage,
  DocumentNotFound,
} from "@/features/document-triage/components/document-detail-page";
import { TriagePage } from "@/features/document-triage/components/triage-page";
import { ForwardBlock } from "@/features/document-forwarding/components/forward-block";
import { otherDocumentSchema } from "@/features/document-forwarding/types/document-forward";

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

/** `/triagem/:id`: the PDF next to the triage result (F18–F20). */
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
      // Continuation of task #41: the forward block of an OTHER document; its
      // `other` is validated by the feature that owns it. The key resets the
      // chosen destination for a new document (review M1).
      otherAction={(document, refresh) => {
        const other = otherDocumentSchema.safeParse(document.other);
        return other.success ? (
          <ForwardBlock
            key={document.id}
            documentId={document.id}
            other={other.data}
            onForwarded={refresh}
          />
        ) : null;
      }}
    />
  );
}
