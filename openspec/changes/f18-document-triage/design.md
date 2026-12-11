## Context

See proposal.md for the motivation and `specs/document-triage/spec.md` for the
behavior. The facts that shape the approach:

- The shared transport (`src/shared/lib/api/create-client.ts`) always
  serializes the body as JSON and reads the answer as text. The upload needs a
  multipart body and the PDF needs a binary answer, so neither fits today.
- Authentication is a Bearer header added by the transport. A plain
  `<iframe src>` or `<object data>` pointing at the API cannot carry it, so the
  PDF must be fetched by the transport and shown from memory.
- Backend `main` has `POST/GET /documents`, `GET /documents/:id`,
  `PATCH /documents/:id/customer`, and, since F19 (#26) and F20 (#27) merged on
  2026-12-09, `proposal`, `contractProposal`, and
  `POST /documents/:id/order-draft`. `GET /documents/:id/file` is backend PR #30.
- Since F19 the detail tells whether the order proposal was confirmed:
  `orderId` (null again when the draft was removed), `orderConfirmedBy`, and
  `orderConfirmedAt`; the 409 of `order-draft` still covers a race.
- For a seller, `outsidePortfolio` marks a customer of another portfolio; the
  API then leaves out the credit alerts, sends no `contractProposal`, and
  answers 404 to `order-draft`. It is always false for the manager.
- A run that failed because the model answered outside the format twice keeps
  the backend agent's error `Invalid AI answer: <issues>` (US-023).
- Features never import each other. Routes receive the session token and the
  user from `src/app` (pattern of `churn-risk-routes.tsx` and
  `contract-routes.tsx`).
- `SyncIndicator` is already in the portal layout, so the triage screens show
  the last ERP sync without extra work (US-002).

## Goals / Non-Goals

**Goals:**

- One feature, `src/features/document-triage`, holding the API calls, schemas,
  view rules, and screens of the triage.
- A small, tested extension of the shared transport for files, reused by any
  later upload or download.
- Corrections that live only in the screen until confirmation (RN-10).

**Non-Goals:**

- Changing the contracts list or the new-order screen.
- A generic file-viewer component in `src/shared`; the viewer stays in the
  feature until a second user appears.
- Offline support or resuming an upload.

## Decisions

### D1. Extend the transport instead of calling `fetch` from the feature

`request` passes a `FormData` body through untouched (no JSON serialization, no
`Content-Type`, so the browser sets the multipart boundary), and a new
`requestBlob(path, options)` returns the answer as a `Blob`. Both keep the
relative-path guard, the auth headers, the 401 handling, the timeout, and
`ApiError` for non-2xx answers. The upload uses a longer timeout (60 s) than the
default 10 s.

- Rejected: `fetch` inside the feature. It would bypass the auth headers, the
  401 flow, and the relative-path guard (AGENTS.md security boundary).
- Rejected: the PDF as base64 inside JSON. It needs a different API and is about
  33% larger.
- The transport is shared by every feature, so the decision is recorded in
  ADR 0005 (`docs/adr/0005-files-through-the-shared-api-transport.md`).

### D2. Show the PDF from a Blob URL with the browser's own viewer

The file is fetched with `requestBlob`, turned into an object URL, and shown in
`<object type="application/pdf">`. Its fallback content, plus an always-present
"Abrir PDF em nova aba" link to the same URL, covers browsers without an inline
viewer (Chrome on Android, for example). The URL is revoked when the detail
unmounts or the file changes. The file query never refetches on its own
(`staleTime: Infinity`) and is dropped soon after leaving (short `gcTime`).

- Rejected: `pdf.js` or another renderer. It is a new dependency that the card
  allows only with approval, and the native viewer is enough on desktop.
- Rejected: `<iframe src="/api/documents/:id/file">`. It cannot send the Bearer
  header.
- When the file request fails (for example before the backend route exists),
  the detail shows "Não foi possível carregar o PDF." and keeps the result.

### D3. Refresh while processing with a status-driven interval

The detail query uses `refetchInterval` as a function of the last answer: 3 s
while the status is RECEIVED or PROCESSING, `false` otherwise. Reads never re-run
the agent, so the refresh costs no AI spending. The list is invalidated after an
upload, a customer choice, and a confirmation.

- Rejected: a fixed interval for every status, which keeps asking after the
  result is final.

### D4. Query keys carry the session and every input

`["documents", sessionKey]` for the list, `["documents", sessionKey, id]` for
the detail, and `["documents", sessionKey, id, "file"]` for the PDF. Saving a
contract invalidates the `["contracts", sessionKey]` prefix so the existing
Contratos page reads it again; that key is matched by value, without importing
the contracts feature.
Choosing the customer and confirming the order read the detail key again
(`exact`) after a refusal, and confirming also after success: the detail stays
fresh for 60 s, so without it a person who goes back right after confirming
would be offered the confirmation again (found in review 5.4).

### D5. Review state as pure functions plus a local reducer

`lib/` holds pure functions: the derived triage state (processing, unreadable,
spending limit, AI error, result), the labels, the per-action error messages,
the order review (initial items from the proposal, corrections, removal and
undo, missing-field validation, confirmation body), and the contract form
(proposal to form values, validation, form values to `POST /contracts` body).
A hook keeps the review in `useReducer`, keyed by document id, so leaving the
page drops it and nothing is persisted before confirmation (RN-10). No client
store holds server data.

### D6. Messages by status code, never the API text

Each action maps the status of its `ApiError` to the Portuguese message of the
spec; anything else falls back to a generic message of that action. The run's
error text is shown only when it equals the backend's Portuguese constant
"Limite de gasto de IA atingido". A run error starting with `Invalid AI answer:`
shows "A leitura do documento falhou. Nada foi gravado." (US-023); any other
run error shows "A análise deste documento falhou.". The proposal alerts are
not errors: their `message` is the backend's Portuguese text (US-019) and is
shown as sent.

- Rejected for now: a typed failure reason in the API. It is more robust than
  the error prefix but changes the backend contract, which this task avoids;
  the prefix is pinned by a test against the backend's text.

### D7. Zod at the boundary

The detail schema follows backend `main` after F19 and F20: `proposal`,
`contractProposal`, `orderId`, `orderConfirmedBy`, and `orderConfirmedAt` are
required and nullable (the optional `proposal` and `contractProposal` used before
the merge are dropped). The notes come from the latest
finished run's `result.notes`, parsed with a lenient schema: anything else is
treated as no notes. Date-times go through `parseAbsolute`; contract dates stay
calendar strings (`YYYY-MM-DD`).

### D8. Roles and navigation come from `src/app`

A `triage` page rule (SELLER, MANAGER) is added to `role-access.ts`, with the
menu entry "Triagem" after "Meus pedidos". The routes `/triagem` and
`/triagem/:id` live in `src/app/routes/triage-routes.tsx`, which passes the
token, the API client, and `canSaveContract` (`role === "MANAGER"`) to the
feature. A confirmed order opens with `navigate("/pedidos/<id>")`, the existing
new-order route, so the feature never imports `order-draft`.

### D9. Money and lists in the contract form

The minimum monthly volume is typed in reais and converted to integer cents
(RN-13); the payment terms are typed as numbers separated by commas
(`30, 60, 90`) and must be distinct and ascending. Dates are text fields typed
as `dd/mm/aaaa` and converted to `YYYY-MM-DD`; an impossible date (31/02) is
invalid.

- Rejected: native date inputs. They show the browser's locale format (for
  example mm/dd/yyyy in English), and the PM requires dd/mm/aaaa everywhere.
  The same validation the API applies runs before sending, so a 400 is rare and
  still mapped.

### D10. One read-only order review for every case that cannot confirm

An order whose customer is outside the seller's portfolio, and an order already
confirmed, both show the proposal items read-only; the first keeps a disabled
"Confirmar e abrir o pedido" with the notice next to it (the PM asked for a
disabled button), the second shows no button and links to the order.

### D11. Portuguese step titles and a hidden owner, computed in the web (PM, 2026-12-09)

The steps arrive with the backend's raw summaries (`pedido.pdf (48213 bytes)`,
`["46042350000111"]` → `["C0086"]`, the agent tools' JSON). A pure function in
the feature's `lib` maps each step to a title and zero to two detail lines by
its kind and tool (table in the spec): READ keeps the file name before
` (<n> bytes)`; the four lookups parse their JSON (a list of strings for the
customer, a string for the product, a list of codes for every output), format
CNPJs with the shared `formatCnpj`, and fall back to the title alone when the
text has another shape; agent tools, refusals, and unknown tools show the title only.
The component only renders the result. For a customer of another portfolio the
web shows the fixed "Carteira de outro vendedor" and ignores `seller`, which the
API keeps sending.

- Rejected: change the API to send Portuguese text or drop `seller`. The PM
  asked for a web-only fix with no API change; the mobile app and the backend
  keep their contract.
- Rejected: show the agent tools' input and output. They are JSON written for
  the model, not for the seller, and may carry identifiers the screen does not
  explain.
- Trade-off: a new backend tool shows "Consulta do agente" until the web learns
  its title, and a change in the lookup summaries degrades to titles only
  instead of breaking the screen.

### D12. The F24 forward block through a slot filled by `src/app` (2026-12-10)

The block (`src/features/document-forwarding/components/forward-block.tsx`,
on `develop`) takes `documentId`, `other`, and `onForwarded`, and calls
`onForwarded` after a success and after a 409. Features never import each
other, so the triage cannot render it.

- `DocumentDetailPage` takes an optional
  `renderOther(document, refresh) => ReactNode` and passes it to the findings,
  which render it for an OTHER document right after the type and the reason
  and before the steps, only when the triage has a result.
- `DocumentRoute` in `src/app/routes/triage-routes.tsx` fills it: it parses
  `document.other` with `otherDocumentSchema.nullable().catch(null)` and renders
  `<ForwardBlock key={document.id} … onForwarded={refresh} />`, or nothing.
- The triage detail schema keeps `other: z.unknown().optional()`: the triage
  does not know its shape, the fixtures stay valid, and an older backend or an
  invalid block only hides the forward block.
- `refresh` is the detail query's `refetch`, so `src/app` never learns the
  triage's query key (D4).
- `key={document.id}` starts every document from its own suggestion, since the
  block keeps the chosen destination in local state.
- After a 409 the reread document is already forwarded, so the block hides its
  form; the conflict message used to live in the form and vanished. The block
  now keeps "Este documento já foi encaminhado." above "Encaminhado para…"
  (F24 component change, 2026-12-10). Rejected: show only who forwarded; the
  person would not learn why their forward did not count.

- Rejected: import `ForwardBlock` in the triage. It breaks the feature boundary
  rule and the boundaries lint.
- Rejected: move `ForwardBlock` to `src/shared`. It is feature behavior with its
  own mutation, not shared UI.
- Rejected: render the block in the route outside the result section. It would
  sit outside "Resultado da triagem" and could not appear before the steps.
- Rejected: copy `otherDocumentSchema` into the triage. Two schemas of the same
  contract would drift.

## Risks / Trade-offs

- [F19/F20 change before their merge] → The shapes are confined to the Zod
  schemas and test fixtures of this feature; after the merge, diff the backend
  schemas and adjust (task 6.1).
- [The backend renames the `Invalid AI answer:` text] → The screen falls back to
  the generic "A análise deste documento falhou.", still without confirmation;
  a typed reason is the follow-up if it changes.
- [`GET /documents/:id/file` is not delivered in time] → The detail degrades to
  "Não foi possível carregar o PDF." with the result still usable; the first
  acceptance criterion is then only partially met, and the change summary says
  so.
- [The inline viewer differs by browser; iOS may show only the first page] → The
  "Abrir PDF em nova aba" link is always present.
- [A large PDF held in memory as a Blob] → One file per open detail, revoked on
  unmount; the API limits files to 10 MB.
- [The transport extension touches every feature] → Additive only (`FormData`
  passthrough and a new method), covered by `create-client.test.ts`; recorded in ADR 0005 because it changes
  the shared transport contract.
- [Typed product and customer codes are error-prone] → The API validates them
  (422 and 404 with Portuguese messages), the PDF excerpt sits next to the
  field, and search is a recorded follow-up.

## Migration Plan

No data migration. The change ships with the portal build; rollback is a revert
of the merge. The screens need backend `main` with F19 and F20 (merged on
2026-12-09); the PDF also needs `GET /documents/:id/file` (backend PR #30).

## Open Questions

- The exact headers of `GET /documents/:id/file` (`Content-Disposition` inline
  or attachment) do not change the approach: the PDF is read as a Blob either
  way. Confirm when the backend task is written.
