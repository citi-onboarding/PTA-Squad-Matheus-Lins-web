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
- [ ] 2.7 Checkpoint with the PM on the Red tests before Green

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

- [ ] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [ ] 5.2 Check the screens in a real browser against the local backend on `feat/f20-contract-from-pdf` with a few PDFs from the client materials (one upload each, to save AI spending) at 390, 768, and 1280 px, keyboard only
- [ ] 5.3 Write `docs/changes/f18-document-triage.md` from the template, evaluate ADR 0005 for the transport extension, and update the indexes
- [ ] 5.4 Review the change with `citi-review-change` and against the task text and acceptance criteria, then open the pull request

## 6. After the backend merges

- [ ] 6.1 When F19/F20 and `GET /documents/:id/file` reach backend `main`, diff their schemas against this feature's, update the schemas and fixtures through a Red-Green cycle if anything changed, and rerun the gates
