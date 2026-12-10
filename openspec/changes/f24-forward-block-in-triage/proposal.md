## Why

Task #41 (F24, US-024) built the forward block but could not show it: the
triage detail (#20) only reached `develop` with web PR #21 on 2026-12-10. Until
the block is in the detail, no OTHER document can be forwarded from the portal,
so Documentos recebidos stays empty in practice. This is task 5.5 of
`f24-document-forward`.

## What Changes

- The triage detail of an OTHER document shows the forward block (summary,
  suggested destination, note, "Encaminhar"), keyed by the document.
- After a forward or a conflict, the detail is read again.
- The 390 px keyboard Playwright + axe test covers the block.

Out of scope: forward rules, inbox, backend, ORDER and CONTRACT documents.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `document-forwarding`: the block appears in the triage detail of an OTHER
  document (ADDED requirement; archive after `f24-document-forward` and
  `f24-finance-document-pdf`).

## Impact

- Business: the uploader or the manager can forward out-of-standard documents
  (US-024).
- API contract: reads `other` of `GET /documents/:id`, already served by the
  backend (#41).
- Code: `document-triage` (keeps `other` and offers a slot), `src/app`
  (composes `ForwardBlock` after validating `other` with
  `document-forwarding`'s schema). No new dependency.
