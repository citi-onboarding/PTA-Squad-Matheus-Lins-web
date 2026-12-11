## 1. SDD

- [x] 1.1 Write the task, proposal, document-triage spec, design, and tasks for F18, F19, and F20 (US-018, US-019, US-020, RN-08, RN-10, RN-13, RN-19)
- [x] 1.2 Run `pnpm exec openspec validate f18-document-triage --strict`
- [x] 1.3 Add `GET /documents/:id/file` to the backend (same visibility as `GET /documents/:id`, `application/pdf`): backend PR #30

## 2. Red

- [x] 2.1 Developer writes transport tests in `create-client.test.ts`: a `FormData` body is sent untouched without a JSON `Content-Type`; `requestBlob` returns a Blob, keeps the auth headers, the relative-path guard, the 401 flow, and throws `ApiError` on non-2xx
- [x] 2.2 Developer writes API and view tests for the feature: Zod validation of the list, the detail (with and without `proposal` and `contractProposal`), the created document, the confirmed order, and the saved contract; type and status labels; the derived triage state (processing, unreadable, spending limit, AI error, result); notes from the latest finished run; the order review functions (initial items, corrections, removal and undo, missing fields, confirmation body); the contract form functions (proposal to values, validation, money in reais to cents, payment terms, body); the per-action error messages
- [x] 2.3 Developer writes component and routing tests with MSW, in the shape of backend `main` and `feat/f20-contract-from-pdf`, for every scenario of the spec: menu by role; finance refused without a request; upload (success, not a PDF, over 10 MB, 400); list fields, order, empty, and failure with retry; PDF next to the result, link fallback, and file failure; processing that refreshes on its own (fake timers); order, other, and contract results; customer choice with 409; unreadable, spending limit, and other AI error without confirmation; not found; order review, removal and undo, blocked confirmation, success opening `/pedidos/:id`, 409, and 422; contract save by the manager with the corrected end date and the list invalidated, amendment notice, seller read-only, 409, 404, and 400; leaving without confirming sends nothing; English detail never shown
- [x] 2.4 Developer writes a Playwright + axe test for the triage flow at 390, 768, and 1280 px, including the keyboard path to upload, correct an item, and confirm
- [x] 2.5 Add stubs with the final signatures that render nothing or reject with "Not implemented", so the tests fail on assertions
- [x] 2.6 Run the new unit and component tests and confirm they fail on assertions; the e2e runs at Consolidation
- [x] 2.7 Checkpoint with the PM on the Red tests before Green (PM review against the PRD on 2026-12-08, folded into section 7)

## 3. Green

- [x] 3.1 Extend `src/shared/lib/api/create-client.ts` with the `FormData` passthrough and `requestBlob`
- [x] 3.2 Implement the schemas, types, API functions, and query options in `src/features/document-triage/`
- [x] 3.3 Implement the pure view, review, form, and message functions in `lib/`, and the review hook
- [x] 3.4 Implement the upload and list page, the detail with the PDF viewer, the result blocks, the customer choice, the order review, and the contract form
- [x] 3.5 Add the `triage` page rule, the "Triagem" menu entry, and the `/triagem` and `/triagem/:id` routes in `src/app`
- [x] 3.6 Run `pnpm test` and confirm every test passes

## 4. Refactor

- [x] 4.1 Remove duplication and clarify names without changing behavior
- [x] 4.2 Run `pnpm typecheck`, `pnpm lint`, and `pnpm test` and confirm the suite stays green

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Check the screens in a real browser against the local backend (`main` with the file route of backend PR #30) with a few PDFs from the client materials (one upload each, to save AI spending) at 390, 768, and 1280 px, keyboard only
- [x] 5.3 Write `docs/changes/f18-document-triage.md` from the template, evaluate ADR 0005 for the transport extension, and update the indexes
- [ ] 5.4 Review the change with `citi-review-change` and against the task text and acceptance criteria, then open the pull request

## 6. After the backend merges

- [ ] 6.1 When F19/F20 and `GET /documents/:id/file` reach backend `main`, diff their schemas against this feature's, update the schemas and fixtures through a Red-Green cycle if anything changed, and rerun the gates (carried out by section 7; the file route is backend PR #30)

## 7. PM addendum and confirmed state (2026-12-08, after the F19/F20 merge)

- [x] 7.1 Fold the PM review (other portfolio, alerts, AI answer outside the format, contract dates, end-date badge, amendment text, highlighted empty fields) and the confirmed state from `orderId`, `orderConfirmedBy`, and `orderConfirmedAt` into the task, proposal, spec, and design; run `pnpm exec openspec validate f18-document-triage --strict`
- [x] 7.2 Red: schema tests (the three confirmation fields required and nullable, `proposal` and `contractProposal` required), view tests (`Invalid AI answer:` state, alerts by item, dd/mm/aaaa parsing and formatting, impossible dates), and route tests for every new scenario: other-portfolio order for a seller and for the manager, three alerts above the items and the price alert on its item, format failure without confirmation, confirmed with and without `orderId`, contract dates, end-date badge, amendment text, empty field for review, invalid typed date; update fixtures; confirm they fail on assertions
- [x] 7.3 Green: implement the minimum to pass and run `pnpm test`
- [x] 7.4 Refactor and rerun `pnpm typecheck`, `pnpm lint`, and `pnpm test`
- [x] 7.5 Update `e2e/document-triage.spec.ts` if the keyboard path changes (dates typed as text) and rerun the section 5 gates

## 8. Review findings (5.4, 2026-12-09)

- [x] 8.1 Fold the stale detail after confirming into the spec (scenarios "Returning after confirming" and "Already confirmed") and design D4; run `pnpm exec openspec validate f18-document-triage --strict`
- [x] 8.2 Red: route tests for going back right after confirming and for a 409 that shows who confirmed it; confirm they fail on assertions
- [x] 8.3 Green: read the detail again after confirming (success and refusal) and run `pnpm test`
- [x] 8.4 Refactor: drop the unused `"date"` type from the shared `Input`, then rerun `pnpm typecheck`, `pnpm lint`, and `pnpm test`
- [x] 8.5 Rerun the section 5 gates

## 9. PM review of 2026-12-09 (develop base, CI, step titles, hidden owner)

- [x] 9.1 Move the PR base to `develop` and merge `origin/develop` (conflicts in `docs/changes/README.md` and `src/app/customer-portal.test.tsx`, both sides kept)
- [x] 9.2 Fold the Portuguese step titles and "Carteira de outro vendedor" into the spec (requirements "The result shows type, reason, customer, notes, and steps" and "A seller cannot build an order for another portfolio") and design D11; run `pnpm exec openspec validate f18-document-triage --strict`
- [x] 9.3 Red: view tests for every step title and detail line (READ, the four lookups with found and nothing found, each agent tool, unknown tool, TOOL_REFUSED, NOTE, CONCLUSION, malformed lookup); route tests for the steps in the result and for "Carteira de outro vendedor" without the owner's name or code; fixtures and the e2e mock in the backend's real step format; drop `toBeInstanceOf(Blob)` from the transport test (fails on Node 22 in CI); confirm the new tests fail on assertions
- [x] 9.4 Green: implement the minimum to pass and run `pnpm test`
- [x] 9.5 Refactor and rerun `pnpm typecheck`, `pnpm lint`, and `pnpm test`
- [x] 9.6 Rerun the section 5 gates and update `docs/changes/f18-document-triage.md`

## 10. F24 forward block in the result (addition of 2026-12-10, F24 task 5.5, US-024)

- [x] 10.1 SDD: proposal addition, spec requirement "An "Outro" document can be forwarded from the result" and its keyboard scenario at 390 px, design D12; run `pnpm exec openspec validate f18-document-triage --strict`
- [x] 10.2 Red: route tests in `src/app/document-triage.test.tsx` (suggestion MANAGER preselected with summary and reason; Financeiro + note sends `{ to: "FINANCE", note }` and then shows "Encaminhado para Financeiro por…"; already forwarded; 409 reads again; another document starts from its own suggestion; no block for ORDER, CONTRACT, or UNREADABLE) and the Playwright + axe case at 390 px with the keyboard in `e2e/document-triage.spec.ts`; confirm they fail for the expected reasons
- [ ] 10.3 Green: `other` in the detail schema and type, the `renderOther` slot, and `renderOther` in `DocumentRoute`; run `pnpm test`
  - [ ] 10.3.1 Found in Green (2026-12-10, option A approved): after a 409 the reread document hides the form and the conflict message with it. Spec updated in both changes; Red in `forward-block.test.tsx` (the message stays once `other.forwarded` arrives); Green in `ForwardBlock`
- [ ] 10.4 Refactor and rerun `pnpm typecheck`, `pnpm lint`, and `pnpm test`
- [ ] 10.5 Gates (`pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`); screenshot of the block at 390 px in `docs/changes/assets/f24-document-forward/`; update `docs/changes/f18-document-triage.md` and `docs/changes/f24-document-forward.md`; tick task 5.5 of `f24-document-forward`
