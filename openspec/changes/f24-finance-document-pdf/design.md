## Context

`ReceivedDocumentsPage` (`document-forwarding`, #41) lists the inbox. The PDF
viewer (`PdfViewer`, #20) lives in `document-triage` (web PR #21) and reads the
file with `requestBlob`, keyed by session. Features may not import each other.

## Goals / Non-Goals

**Goals:** reuse the #20 viewer as is; no change to #21's files.

**Non-Goals:** a viewer in a dialog or a new page; finance actions.

## Decisions

### D1. The page takes a per-item slot; `src/app` composes the viewer

`ReceivedDocumentsPage` takes `pdfAction?: (item) => ReactNode`, rendered at the
end of each item. `src/app/routes/received-documents-routes.tsx` passes
`ReceivedDocumentPdf`, which toggles "Abrir PDF"/"Fechar PDF" (with
`aria-expanded`) and renders `PdfViewer` under the item. Same pattern as the
customer record's `orders` and `risk` slots. Rejected: moving `PdfViewer` to
`src/shared` (edits #21's files); a viewer copy in `document-forwarding`
(duplication).

### D2. The viewer opens inline

Inline keeps the item's summary and note next to the PDF and needs no new
dialog; the viewer already caps its height and fills the width.

## Risks / Trade-offs

- [Viewer props change in `document-triage`] → the composition in `src/app`
  breaks at type check and in the screen test.
- [Backend not deployed] → finance sees the viewer's load error until the
  backend change is deployed.
