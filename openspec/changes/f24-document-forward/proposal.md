## Why

An OTHER document from the triage reaches nobody who should handle it. Task
#41 (F24, US-024) lets the uploader forward it to finance or the manager, with
the triage's suggestion preselected, and gives both an inbox page.

## What Changes

- A forward block for an OTHER document: summary, the suggested destination
  preselected, a switch between Financeiro and Gerente, an optional note, and
  "Encaminhar"; afterwards "Encaminhado para X por Y em Z".
- The page `/documentos/recebidos` ("Documentos recebidos") with a menu item
  for finance and the manager.
- Types, API functions, queries and MSW handlers for the forward and the inbox.
- Not included:
  - fitting the block into the #20 triage detail (waits for web PR #21);
  - resolving or answering from the inbox; forwarding orders or contracts.

## Capabilities

### New Capabilities

- `document-forwarding`: the forward block and the received-documents page.

### Modified Capabilities

None.

## Impact

- **Routes and navigation:** a new protected route and menu item
  (`received-documents` page for FINANCE and MANAGER).
- **API:** consumes `POST /documents/:id/forward` and `GET /documents/inbox`
  from the backend change `f24-document-forward`.
- **Security:** the role rule in `role-access.ts` mirrors the API (RN-08).
- **Documentation:** `docs/tasks/document-forward/task.md` and the change
  summary.
