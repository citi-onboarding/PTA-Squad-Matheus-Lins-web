## Why

Orders and supply contracts reach DistriLux as PDFs, and the backend already
stores them, runs the AI triage, and proposes the type, the customer, the order
items, and the contract terms (F18, F19, F20; backend #16 to #19). The portal has
no screen for any of it, so sellers and the manager cannot use the triage, and
nothing the agent reads can become an order or a contract. This change adds the
triage screen with human review: nothing read from a document is saved without
an explicit confirmation (US-018, US-019, US-020, US-023, RN-08, RN-10). Task:
`docs/tasks/document-triage/task.md` (card #20, due 2026-12-11).

## What Changes

- A "Triagem" menu entry and `/triagem` page for sellers and the manager: upload
  one PDF (at most 10 MB) and list the visible documents, newest first.
- A document detail at `/triagem/:id`: the PDF next to the result (type and
  reason, customer or customer options, notes found in the document, agent
  steps), stacked at 390 px. When the browser cannot show the PDF inline, an
  "Abrir PDF em nova aba" link opens it.
- Order review: proposed items with their PDF excerpt, the alerts highlighted
  above the items (the price alert also on its item), items for review with an
  editable product code and quantity, item removal with "Desfazer", and
  "Confirmar e abrir o pedido", which opens the Draft order on the existing
  new-order screen. A seller's order for a customer of another portfolio is
  read-only, with the owner seller, a notice, and the button disabled.
- Contract review: the proposed fields in a form with dates as dd/mm/aaaa, the
  "Data de fim calculada" badge, the amendment notice, highlighted fields for
  review, and "Salvar contrato" for the manager; sellers see the proposal
  read-only. The saved contract shows in the existing Contratos list.
- States: received or processing (refreshes on its own), unreadable, AI error,
  AI answer outside the format (US-023), AI spending limit reached, already
  confirmed (who, when, and the order link), and not found.
- The PM's review of 2026-12-08 against the PRD added the other-portfolio,
  alert, format-failure, and contract-date states; none changes the API.
- The shared API transport learns to send a file and to receive a binary
  response, which the upload and the PDF need.
- Addition of 2026-12-10 (F24 task 5.5, US-024): the result of an "Outro"
  document shows the F24 forward block (summary, suggested destination, note,
  "Encaminhar") after the type and reason. The block is the
  `document-forwarding` feature's, already on `develop`; `src/app` places it in
  a slot of the detail, because features never import each other.

Out of scope: forwarding an unreadable "Outro" document, the inbox and the
forward itself (delivered by `f24-document-forward`), the PDF price next
to the ERP price (F25), product and customer search inside the triage, the
contracts list (already delivered by `f21-contracts`), re-running the agent, and
any backend change made here.

## Capabilities

### New Capabilities

- `document-triage`: uploading PDFs, listing them, reviewing the triage result
  next to the document, choosing the customer, confirming an order proposal, and
  saving a contract proposal, with every triage state.

### Modified Capabilities

None. `openspec/specs/` holds no capability yet; the contracts list behavior
(`f21-contracts`) and the new-order screen (`f05-order-builder`) are reused
without requirement changes.

## Impact

- **Business:** sellers turn an order PDF into a Draft order in minutes, and the
  manager records supply contracts from their PDFs, so notice deadlines (RN-11)
  are tracked from the document itself. A person always checks the result first
  (RN-10).
- **Security:** the API enforces who sees each document (a seller only their
  own; the manager all, RN-08) and that only the manager saves contracts; the
  screen mirrors it and shows "Documento não encontrado" for another seller's
  document. Customers carry identification only, never credit data (backend
  ADR 0015). Text found in a document is shown as notes and never acted on
  (RN-19). The PDF is fetched with the session, never through a public URL, and
  no AI key is involved in the portal (RN-14).
- **API contract:** reads `GET /documents`, `GET /documents/:id`, and
  `GET /documents/:id/file`; writes `POST /documents` (multipart),
  `PATCH /documents/:id/customer`, `POST /documents/:id/order-draft`, and
  `POST /contracts`. Every JSON answer is validated with Zod at the feature
  boundary. The F19/F20 fields (`proposal`, `contractProposal`, `orderId`,
  `orderConfirmedBy`, `orderConfirmedAt`) and `order-draft` are on backend
  `main` since 2026-12-09; `GET /documents/:id/file` is backend PR #30. The
  `other` block of the detail and `POST /documents/:id/forward` are backend F24
  (#34, on `develop`); this change only reads `other` and lets the F24 block
  send the forward.
- **Code:** a new `src/features/document-triage` feature; the `triage` page rule,
  menu entry, and routes in `src/app`; file upload and binary download in
  `src/shared/lib/api/create-client.ts`. No new dependency.
- **Documentation:** `docs/tasks/document-triage/task.md`,
  `docs/changes/f18-document-triage.md`, the changes index, and an ADR for the
  transport extension if the consolidation review confirms it is cross-cutting.
