import { useNavigate, useParams } from "react-router-dom";

import { useSession } from "@/features/auth/hooks/use-session";
import { ForwardBlock } from "@/features/document-forwarding/components/forward-block";
import { otherDocumentSchema } from "@/features/document-forwarding/types/document-forward";
import {
  DocumentDetailPage,
  DocumentNotFound,
} from "@/features/document-triage/components/document-detail-page";
import { TriagePage } from "@/features/document-triage/components/triage-page";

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
      // F24 joins the triage here: features never import each other (design D12).
      renderOther={(document, refresh) => {
        const other = otherDocumentSchema
          .nullable()
          .catch(null)
          .parse(document.other ?? null);
        return other ? (
          <ForwardBlock
            key={document.id}
            documentId={document.id}
            other={other}
            onForwarded={refresh}
          />
        ) : null;
      }}
    />
  );
}
