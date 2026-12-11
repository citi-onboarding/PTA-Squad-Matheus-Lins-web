import { DocumentList } from "./document-list";
import { UploadForm } from "./upload-form";

/** Triagem: upload a PDF and list the documents sent (F18, US-018). */
export function TriagePage({
  sessionKey,
  onUploaded,
}: {
  /** The current session; documents are cached per session (RN-08). */
  sessionKey: string;
  /** Opens the new document's detail. */
  onUploaded: (id: number) => void;
}) {
  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        Triagem
      </h1>
      <UploadForm sessionKey={sessionKey} onUploaded={onUploaded} />
      <DocumentList sessionKey={sessionKey} />
    </section>
  );
}
