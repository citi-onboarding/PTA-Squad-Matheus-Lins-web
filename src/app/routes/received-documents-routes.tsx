import { useSession } from "@/features/auth/hooks/use-session";
import { ReceivedDocumentsPage } from "@/features/document-forwarding/components/received-documents-page";

// Renders inside RequireRole("received-documents"), so the session is
// loaded. The session token keys the inbox cache (RN-08).

/** `/documentos/recebidos`: the documents forwarded to finance or the manager. */
export function ReceivedDocumentsRoute() {
  const { token } = useSession();
  if (!token) return null;
  return <ReceivedDocumentsPage sessionKey={token} />;
}
