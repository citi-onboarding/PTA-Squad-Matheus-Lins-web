---
change_id: f18-document-triage
date: 2026-12-10
status: in-progress
owners: [FlavioNorberto]
tags:
  [
    F18,
    F19,
    F20,
    US-018,
    US-019,
    US-020,
    US-023,
    RN-08,
    RN-10,
    RN-13,
    RN-19,
    triage,
  ]
related_adrs: [ADR-0005]
openspec_change: openspec/changes/f18-document-triage/
---

# Triage screen with human review for order and contract PDFs

## Objective

The backend already stores order and contract PDFs, runs the AI triage, and
proposes the type, the customer, the order items, and the contract terms (F18,
F19, F20), but the portal had no screen for it. This change adds "Triagem":
sellers and the manager upload a PDF, check the result next to the document,
correct it, and confirm it, so nothing read from a document is saved without a
person's confirmation (US-018, US-019, US-020, RN-10; card #20).

## Change made

- Shared transport (`src/shared/lib/api/create-client.ts`): `request` passes a
  `FormData` body through untouched (no JSON serialization or `Content-Type`,
  so the browser sets the multipart boundary), and the new
  `requestBlob(path, options)` reads a binary answer as a `Blob`. Both go
  through one internal `send()` that keeps the relative-path guard, the auth
  headers, the timeout, the 401 flow, and `ApiError` for non-2xx answers
  (design D1).
- New feature `src/features/document-triage/`:
  - `types/document.ts`: Zod schemas of the backend documents contracts on
    `main` after F19 and F20 (list, detail with `proposal`,
    `contractProposal`, `orderId`, `orderConfirmedBy`, `orderConfirmedAt`,
    created document, confirmed order, saved contract).
  - `api/*`: seven functions over the injected `ApiClient` (list, upload with a
    60 s timeout, detail, file, customer choice, order draft, contract).
  - `queries/document-queries.ts`: keys `["documents", sessionKey]`,
    `[..., id]`, and `[..., id, "file"]`; the detail asks again every 3 s while
    RECEIVED or PROCESSING; the file is never refetched on its own and is
    dropped when the detail closes; choosing the customer and confirming the
    order read the detail again (confirming also after success); saving a
    contract invalidates `["contracts", sessionKey]` by value (design D3, D4).
  - `lib/`: pure functions for labels, the file check, the triage state
    (including the spending limit and the `Invalid AI answer:` format failure),
    the notes of the latest finished run, the order review (corrections,
    removal and undo, missing fields, confirmation body, price alerts by item,
    review mode), the contract form (dd/mm/aaaa dates, reais to cents,
    payment terms, body), and the Portuguese message of each API error.
  - `components/`: the upload and list page, the detail with the PDF viewer
    (`<object>` from an object URL plus "Abrir PDF em nova aba"), the result
    blocks, the customer choice, the order review (editable, no customer,
    another portfolio, or already confirmed), and the contract form or its
    read-only view.
- `src/app`: the `triage` page rule (SELLER and MANAGER) in `role-access.ts`,
  the "Triagem" menu entry after "Meus pedidos", and the `/triagem` and
  `/triagem/:id` routes in `routes/triage-routes.tsx`, which pass the session,
  `canSaveContract` (manager), and the navigation to `/pedidos/:id`.
- Shared code: `formatCnpj` moved from the customer-lookup feature to
  `src/shared/lib/cnpj.ts`; the shared `Input` gains the optional `describedBy`
  and `needsReview` props.
- The PM review against the PRD (2026-12-08) was folded into the specification
  after the first Green and implemented in a second Red-Green-Refactor cycle
  (tasks section 7).
- The review (task 5.4) found that the detail stayed cached for 60 s after
  confirming, so going back offered the confirmation again; a third cycle
  (tasks section 8) reads the detail again after confirming and drops the
  unused `"date"` type the first cycle had added to `Input`.
- The PM review of 2026-12-09 (tasks section 9) moved the pull request base to
  `develop` and merged it into this branch (merge commit `648d807`), and a
  fourth cycle added `lib/agent-steps.ts`: `stepView` turns each recorded step
  into a Portuguese title and detail lines by its kind and tool (design D11),
  and the result no longer names the seller who owns another portfolio. The
  transport test no longer checks `toBeInstanceOf(Blob)`, which fails on
  Node 22 in CI because the Node `Response` returns Node's own `Blob`.
- Addition of 2026-12-10 (F24 task 5.5, US-024, tasks section 10, design D12):
  the detail schema keeps `other` (`z.unknown().optional()`), the detail offers
  an optional `renderOther(document, refresh)` slot after the type and reason,
  and `DocumentRoute` fills it with the F24 `ForwardBlock` (parsed with
  `otherDocumentSchema`, keyed by document id, `refresh` = the detail's
  `refetch`). `ForwardBlock` keeps the 409 message above "Encaminhado para…"
  once the reread document is forwarded.

## Resulting behavior

- Sellers and the manager see "Triagem" in the menu; finance and admin do not,
  and opening `/triagem` shows "Você não tem acesso a esta página" without any
  document request.
- The page accepts one PDF of up to 10 MB. Other files read "Envie um arquivo
  PDF." or "O arquivo passa de 10 MB." and are not sent; a 400 reads "Não foi
  possível enviar este arquivo. Envie um PDF de até 10 MB.". A successful upload
  opens the new document as processing.
- The list shows the documents newest first with file name, type, customer
  code or "Cliente não identificado", status label, and upload date and time in
  Recife ("08/12/2026 às 10:15"); it reads "Nenhum documento enviado" when empty
  and offers "Tentar de novo" on failure.
- The detail shows the PDF next to the result (stacked at 390 px, PDF first),
  fetched with the session. "Abrir PDF em nova aba" is always offered; a file
  that cannot load reads "Não foi possível carregar o PDF." and the result stays.
- A processing document refreshes on its own until it finishes, without a
  confirm button.
- A finished document shows the type and reason, the customer (legal name, CNPJ,
  code), the notes found in the document as text that was not followed (RN-19),
  and the agent steps. A customer outside the reader's portfolio is marked
  "Fora da sua carteira" with "Carteira de outro vendedor", never the owner
  seller's name or code. An "Outro" document shows only type, reason, and
  steps, plus the F24 forward block: the summary, "Financeiro" and "Gerente"
  with the suggestion selected and its reason, an optional note, and
  "Encaminhar"; afterwards "Encaminhado para … por … em …". A 409 reads "Este
  documento já foi encaminhado." next to who forwarded first. Orders,
  contracts, unreadable documents, and a detail without a valid `other` show
  no block.
- Each step reads a Portuguese title: "Leitura do documento" with the file name
  only; "Busca do cliente pelo CNPJ" or "pelo nome" and "Busca do produto pelo
  código" or "pela descrição" with "Buscado: …" (CNPJ formatted) and
  "Encontrado: …" or "Nada encontrado"; the agent tools by title only
  ("Consulta de clientes", "Consulta de produtos", "Consulta de títulos",
  "Consulta de contratos", "Proposta de pedido", "Proposta de contrato",
  "Sugestão de encaminhamento", or "Consulta do agente" for any other);
  "Consulta recusada"; "Texto encontrado no documento" with the note; and
  "Conclusão" with the summary. No step shows JSON, a byte count, or a tool
  name.
- Customer options can be chosen; a 409 reads "O cliente deste documento já foi
  escolhido." and a 422 "Este cliente não está entre as opções.".
- Failure states offer no confirmation: "Não foi possível ler este arquivo";
  "Limite de gasto de IA atingido" with "A triagem não rodou."; "A leitura do
  documento falhou. Nada foi gravado." when the AI answered outside the format
  (US-023); and "A análise deste documento falhou." for any other error, whose
  text is never shown.
- Another seller's document, or an invalid id, reads "Documento não
  encontrado".
- Order review: every alert is highlighted above the items, and the price alert
  is also shown on its item. Items show their PDF excerpt; items for review
  stand out and take a typed product code and quantity; any item can be removed
  and restored with "Desfazer". Confirming with missing fields sends nothing
  and names them; a success opens the Draft order on the new-order screen; 409,
  422, and 404 read their Portuguese messages. Going back to the document right
  after confirming shows it as confirmed, and a 409 shows who confirmed it
  first instead of the confirm button.
- A seller's order for a customer of another portfolio shows "Carteira de
  outro vendedor", "Cliente de outra carteira: você não pode montar este pedido", read-only
  items, and a disabled "Confirmar e abrir o pedido", with no credit data. The
  manager sees the same document editable.
- A document already confirmed reads "Este documento já foi confirmado." with
  who and when, offers "Abrir pedido" while the draft exists, and shows the
  items read-only without a confirm button.
- Contract review: the manager gets a form filled with the proposal, dates typed
  and shown as dd/mm/aaaa (an impossible date is refused), "Data de fim
  calculada" when the end date came from a term, the notice "Este contrato tem
  termo aditivo: valem a vigência e as condições do aditivo mais recente", and
  fields for review highlighted with their reason and excerpt. "Salvar contrato"
  reads "Contrato salvo" and links to Contratos, where it is listed; 409, 404,
  and 400 read their Portuguese messages. A seller sees the proposal read-only
  with "Somente a gerente pode salvar contratos.".
- Every API error shows a Portuguese message; a 401 follows the existing
  expired-session flow.

## Impact

- Routes and navigation: new `/triagem` and `/triagem/:id`, and a "Triagem" menu
  entry for sellers and the manager. Other routes are unchanged.
- API: reads `GET /documents`, `GET /documents/:id`, and
  `GET /documents/:id/file`; writes `POST /documents` (multipart),
  `PATCH /documents/:id/customer`, `POST /documents/:id/order-draft`, and
  `POST /contracts`. It needs backend `main` with F19 and F20 (merged on
  2026-12-09) and backend PR #30 for the file route; without that route the
  detail shows "Não foi possível carregar o PDF." and the result still works.
- Shared transport: every feature's `ApiClient` now also has `requestBlob` and
  accepts a `FormData` body. JSON requests behave as before (the existing
  transport tests still pass).
- Shared components: `Input` gains two optional props; existing callers are
  unchanged. `formatCnpj` moved to `src/shared/lib/cnpj.ts` and the
  customer-lookup feature now imports it from there.
- Coupling to backend text: the format-failure state depends on the backend
  agent error starting with `Invalid AI answer:`, and the spending-limit state
  on "Limite de gasto de IA atingido". If either text changes, the screen falls
  back to the generic failure, still without confirmation.
- No new dependency or environment variable. No change to static delivery or
  Nginx.

## Validations executed

- First cycle, Red:
  `pnpm exec vitest run src/shared/lib/api/create-client.test.ts src/features/document-triage src/app/document-triage.test.tsx`:
  `Test Files 7 failed (7)`, `Tests 187 failed | 12 passed (199)`; failures
  were "Not implemented" stubs or missing UI elements (the 12 passing tests are
  the existing transport tests and the finance and admin menu checks).
- First cycle, Green: `pnpm test`: `64` files, `803 passed`. Refactor:
  `pnpm test` `803 passed`.
- Second cycle (PM review and confirmed state, tasks section 7), Red, same
  command: `Test Files 5 failed | 2 passed (7)`,
  `Tests 44 failed | 187 passed (231)`, every failure on an assertion; typecheck
  failed only on the detail schema against the new type.
- Second cycle, Green: same command `Test Files 7 passed (7)`,
  `Tests 231 passed (231)`; `pnpm test` `Test Files 64 passed (64)`,
  `Tests 835 passed (835)`; `pnpm typecheck` and `pnpm lint` clean.
- Second cycle, Refactor: `pnpm exec vitest run src/features/document-triage src/app/document-triage.test.tsx`
  `Tests 216 passed (216)`; `pnpm test` `Tests 835 passed (835)`;
  `pnpm typecheck` and `pnpm lint` clean.
- Consolidation, after commit `d973be8`:
  - `pnpm format:check`: `All matched files use Prettier code style!`
  - `pnpm verify` (typecheck, lint, test, spec:validate, skills:check), exit 0:
    `Test Files 64 passed (64)`, `Tests 835 passed (835)`,
    `Totals: 14 passed, 0 failed (14 items)`, 7 `citi-*` skills mirrored and 6
    `openspec-*` skills in both targets.
  - `pnpm exec openspec validate f18-document-triage --strict`:
    `Change 'f18-document-triage' is valid`.
  - `pnpm test:coverage`: `Tests 835 passed (835)`; all files 95.43 %
    statements, 93.63 % branches, 97.2 % functions, 96.26 % lines.
  - `pnpm build`: `tsc --noEmit` and `vite build` succeeded (`built in 2.37s`),
    with the existing warning about a chunk over 500 kB.
  - `pnpm test:e2e`: `97 passed (2.8m)`, including
    `e2e/document-triage.spec.ts` at 390, 768, and 1280 px with axe and the
    keyboard path to upload, correct an item, and confirm.
  - Docker image: Not applicable; no Dockerfile, static delivery, or Nginx
    change.
- Third cycle (review findings, tasks section 8):
  - Red: `pnpm exec vitest run src/app/document-triage.test.tsx`:
    `Tests 2 failed | 65 passed (67)`, both on assertions (the confirmed text
    and the confirmer's name never appeared).
  - Green: `pnpm exec vitest run src/app/document-triage.test.tsx src/features/document-triage`
    `Test Files 6 passed (6)`, `Tests 218 passed (218)`; `pnpm typecheck` and
    `pnpm lint` clean; `pnpm test` `Tests 837 passed (837)` on two runs (a first
    run had one timeout in the unrelated sign-in test under load).
  - Refactor: `pnpm typecheck` and `pnpm lint` clean; `pnpm test`
    `Test Files 64 passed (64)`, `Tests 837 passed (837)`.
  - Gates after the refactor: `pnpm format:check` clean; `pnpm verify` exit 0
    (`Tests 837 passed (837)`, `Totals: 14 passed, 0 failed (14 items)`);
    `pnpm test:coverage` all files 95.44 % statements, 93.63 % branches,
    97.21 % functions, 96.27 % lines; `pnpm build` succeeded with the same
    chunk warning; `pnpm test:e2e` `97 passed (3.5m)`.
- After merging `origin/main` into this branch (merge commit `39b68ae`;
  conflicts in `src/app/portal/portal-menu.tsx` and `docs/changes/README.md`,
  resolved by keeping both sides):
  - `pnpm format:check`: clean.
  - `pnpm verify`, exit 0: `Test Files 67 passed (67)`,
    `Tests 927 passed (927)`, `Totals: 17 passed, 0 failed (17 items)`.
  - `pnpm test:coverage`: `Tests 927 passed (927)`; all files 95.64 %
    statements, 93.23 % branches, 97.27 % functions, 96.6 % lines.
  - `pnpm build`: succeeded, with the same chunk warning.
  - `pnpm test:e2e`: `114 passed (4.3m)`, `2 skipped` (the
    `admin-backend.spec.ts` tests from `main`, which need an isolated backend).
    Two earlier runs were not counted: the first stopped when the session
    ended, after two `admin.spec.ts` tests at 390 px timed out under load
    (`admin.spec.ts` alone: `6 passed (42.1s)`); the second reused a stale
    preview server on port 4173 that went down mid-run
    (`ERR_CONNECTION_REFUSED` in 51 tests).
- Fourth cycle (PM review of 2026-12-09, tasks section 9), on top of the
  `origin/develop` merge (`648d807`; after the merge `pnpm test`
  `Test Files 70 passed (70)`, `Tests 962 passed (962)`, typecheck and lint
  clean):
  - Red: `pnpm exec vitest run src/shared/lib/api/create-client.test.ts src/features/document-triage src/app/document-triage.test.tsx`:
    `Test Files 2 failed | 5 passed (7)`, `Tests 27 failed | 229 passed (256)`;
    22 step tests on the "Not implemented" stub and 5 route tests on missing
    text ("Leitura do documento", "Carteira de outro vendedor").
  - Green: same command `Tests 256 passed (256)`; `pnpm test`
    `Test Files 70 passed (70)`, `Tests 985 passed (985)`.
  - Refactor: `stepView` moved to `lib/agent-steps.ts`; `pnpm test`
    `Test Files 71 passed (71)`, `Tests 985 passed (985)` on two runs. Two
    earlier full runs failed "shows the document as confirmed when going back
    right after confirming" because the node found was replaced when the
    detail rendered again; the test now queries inside `waitFor`. The
    coverage run showed that the "not JSON" case used a valid JSON number; it
    now uses text, and two tool names inherited from `Object` (`toString`,
    `constructor`) failed before the tables became `Map`s
    (`Tests 2 failed | 22 passed (24)`, then all passed).
  - Gates: `pnpm format:check` clean; `pnpm verify` exit 0
    (`Tests 987 passed (987)`, `Totals: 20 passed, 0 failed (20 items)`, with
    the untracked F15 evidence folder moved out of `openspec/changes/`);
    `pnpm test:coverage` `Tests 987 passed (987)`, all files 95.7 %
    statements, 92.93 % branches, 97.46 % functions, 96.74 % lines (a first run
    failed once in the unrelated `commercial-dashboard.test.tsx` retry test
    under coverage load); `pnpm build` succeeded with the same chunk warning;
    `pnpm test:e2e` `120 passed (3.2m)`, `2 skipped`.
- Fifth cycle (F24 forward block, tasks section 10, 2026-12-10):
  - Red: `pnpm exec vitest run src/app/document-triage.test.tsx src/features/document-triage`:
    `Tests 6 failed | 247 passed (253)`, every failure "Unable to find
    role=region and name Documento fora do padrão" (the four no-block guards
    pass by design); the new e2e case failed on the missing block.
  - Found in Green (10.3.1, option A): after a 409 the reread document hid the
    form and its message. Red in `forward-block.test.tsx` and the route test:
    `2 failed`; Green kept the message above "Encaminhado para…".
  - Green: triage and forwarding tests `Tests 269 passed (269)`; `pnpm test`
    `Test Files 71 passed (71)`, `Tests 998 passed (998)`; e2e triage and
    forwarding `7 passed`.
  - Refactor: `forwardBlockOf` in the route; `pnpm test` `998 passed`.
  - Gates before merging the remote branch: `pnpm verify` exit 0 (`998
passed`, OpenSpec `20 passed`), coverage 95.48 / 92.92 / 97.37 / 96.5,
    build ok, `pnpm test:e2e` `121 passed (3.4m)`, `2 skipped`.
  - After merging `origin/feat/f18-triage-screen` (Thiago's merge of
    `develop` with PR #26, merge commit `666f933`, no conflicts):
    `pnpm format:check` clean; `pnpm verify` exit 0 (`Tests 999 passed (999)`,
    `Totals: 21 passed, 0 failed (21 items)`); `pnpm test:coverage`
    `999 passed`, all files 95.71 % statements, 93.06 % branches, 97.47 %
    functions, 96.75 % lines; `pnpm build` ok; `pnpm test:e2e`
    `122 passed (3.7m)`, `2 skipped`. Two earlier full `pnpm test` runs had
    one 5 s timeout each in `auth-flow.test.tsx` and `admin.test.tsx` under
    load (both files alone: `68 passed`).
  - Screenshots at 390 px:
    `docs/changes/assets/f24-document-forward/triage-forward-block-390.png`
    and `triage-forwarded-390.png`.
- Browser check (task 5.2, 2026-12-08 and 2026-12-09) against the local backend
  on `feat/f18-document-file` (backend `main` plus the file route of PR #30),
  with the ERP offline (last sync 03/12/2026 14:56), four uploads from the
  client materials, US$ 0.0086 estimated AI cost in total:
  - Contract "CF-2025-016 + 1º aditivo" (manager): customer C0014 from the
    backend customer base, dates in dd/mm/aaaa, amendment notice, fields for
    review; saved and listed in Contratos. The PDF loaded again after leaving
    and reopening the detail, after a reload, and in a new tab
    (`GET /documents/:id/file` 200, Bearer header). A seller did not see the
    manager's document.
  - `PC-2026-1187.pdf` (seller Patrícia Lins): no CNPJ in the PDF, and the
    customer (C0086, Carla Menezes' portfolio) is not found by name outside the
    uploader's portfolio, so both the seller and the manager saw "Cliente não
    identificado: não é possível abrir este pedido pela triagem." without a
    confirm button. (Backend change `f18-name-search-all-portfolios`, ADR 0018,
    resolves this case; see Implementation notes.)
  - "OC-7781 Comercial Escada" (Patrícia): CNPJ of C0103, Marcos Viana's
    portfolio; the seller saw the owner seller, the other-portfolio notice,
    read-only items, and a disabled confirm. The manager confirmed it (Draft
    #11) and the seller then saw it as confirmed by Fernanda Cavalcanti.
  - "0412-2026 Construtora Maracatu" (Patrícia, own customer C0032): alerts
    above the items, including overdue receivables; the seller confirmed it
    (Draft #10) and the manager then saw it as confirmed by Patrícia Lins with
    "Abrir pedido".
  - 390 px with the keyboard only: no horizontal scroll and every action
    reachable. Sending the Drafts to the ERP was not checked: the ERP was
    offline and the order screen read "O ERP não conseguiu conferir o pedido
    agora." (F07 behavior, outside this change).

## Related artifacts

- Task: `docs/tasks/document-triage/task.md`.
- Proposal: `openspec/changes/f18-document-triage/proposal.md`.
- Specification: `openspec/changes/f18-document-triage/specs/document-triage/spec.md`.
- Design: `openspec/changes/f18-document-triage/design.md`.
- Tasks: `openspec/changes/f18-document-triage/tasks.md`.
- Backend: `src/modules/documents` and `src/modules/contracts` in
  `PTA-Squad-Matheus-Lins-Backend` (F18 #16–#17, F19, F20, F21), backend ADR
  0015 (customer identification only, no credit data), and PR #30
  (`GET /documents/:id/file`).
- ADR: [0005](../adr/0005-files-through-the-shared-api-transport.md), files go
  through the shared API transport (design D1 and D2): the change extends the
  `ApiClient` every feature uses and sets the rule that protected files are
  fetched with the session through it. The other decisions (dates typed as
  text, the order review modes, the format failure read from the error prefix,
  the two optional `Input` props) are local and reversible and are recorded in
  `design.md` D6, D9, and D10.

## Usage

Sign in as a seller or the manager and open "Triagem" in the menu. Choose a PDF
and send it; the document opens and refreshes until the result is ready. Review
the order or the contract next to the PDF and confirm it ("Confirmar e abrir o
pedido" or, for the manager, "Salvar contrato").

## Implementation notes

- A PDF without a CNPJ for another seller's customer: with backend `main` as
  checked on 2026-12-08, the name lookup stayed in the uploader's portfolio,
  so the seller saw "Cliente não identificado" instead of the other-portfolio
  notice. The PM decided on 2026-12-09 that the name lookup must reach every
  portfolio when the PDF writes the customer's whole legal name (never for a
  partial or generic name); the backend change `f18-name-search-all-portfolios`
  (backend ADR 0018, superseding ADR 0015) implements it. The customer is then
  offered with "Fora da sua carteira" and, once chosen, shown read-only with the
  disabled confirmation, which this screen already does (scenarios "Choosing an
  option" and "Seller opens another portfolio's order"). No web change is
  needed; the case shows only after that backend change reaches `main`.
- The contract list (`f21-contracts`) has no detail page, so a saved contract
  cannot be opened from Contratos; a link from the contract to its source
  document (`documentId`) would be a separate task.
- jsdom loses the file name and bytes of a `FormData` (MSW
  `request.formData()` throws), so unit tests check the `file` field and the
  PDF type, and the e2e sends the real file.
- The PDF viewer keeps one justified `react-hooks/set-state-in-effect`
  exception to create and revoke the object URL.
- The "Meus pedidos" list may take up to 60 s to show an order opened from a
  document: this feature cannot invalidate the orders feature's keys without
  importing it, and the order screen opens on its own.
