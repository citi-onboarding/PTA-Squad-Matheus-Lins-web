## Why

F24 / US-024 (task #44, continuation of #41; PM decision of 2026-12-10).
Finance reads forwarded documents in Documentos recebidos but cannot open the
original PDF to handle a charge or payment slip. The backend change
`f24-finance-document-file` lets finance read the PDF of a document forwarded
to FINANCE; the portal needs the button.

## What Changes

- "Abrir PDF" on each item of Documentos recebidos shows the triage PDF viewer
  (#20) under the item; "Fechar PDF" hides it.

Out of scope: the manager's access, the triage screens, finance acting on the
document, and any change to web PR #21.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `document-forwarding`: Documentos recebidos opens the PDF of each item (ADDED
  requirement; capability introduced by `f24-document-forward`, archive after
  it).

## Impact

- Business: finance handles a forwarded charge with the original document.
- Security: the API decides who reads the file (backend change); the screen
  only asks for it.
- API contract: consumes `GET /documents/:id/file` as finance; depends on the
  backend change being deployed.
- Code: `document-forwarding` (a slot per item), `src/app` (composes the #20
  `PdfViewer` from `document-triage`, merged with web PR #21).
