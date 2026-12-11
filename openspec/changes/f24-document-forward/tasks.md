## 1. SDD

- [x] 1.1 Fill in `docs/tasks/document-forward/task.md` with `citi-task-spec`
- [x] 1.2 Write the proposal, the `document-forwarding` delta spec and these tasks
- [x] 1.3 Run `openspec validate f24-document-forward --strict`
- [x] 1.4 Obtain explicit approval of the SDD and the Red plan

## 2. Red (`citi-tdd-cycle`)

- [x] 2.1 Developer writes the Vitest + Testing Library + MSW tests from the scenarios: block with and without a suggestion, switch and forward, already forwarded, 409 and other errors; page items, empty, error and retry, menu and access by role
- [x] 2.2 Developer writes the Playwright + axe test at 390 px and keyboard only, with the API simulated
- [x] 2.3 Run the tests and confirm they fail for the expected reasons
- [x] 2.4 Obtain explicit Green approval
- [ ] 2.5 Checkpoint with the PM on the Red tests

## 3. Green

- [x] 3.1 Types, API functions, queries, block, page, route, menu item, MSW handlers
- [x] 3.2 Run the new tests until they pass; obtain explicit Refactor approval

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior; rerun the tests

## 5. Consolidation

- [x] 5.1 Check in a real browser against the local API at 390 px and keyboard only (Docker)
- [x] 5.2 Run the gates with `citi-verify-scope`
- [x] 5.3 Run `citi-close-change` and `citi-review-change`
- [ ] 5.4 Run `citi-prepare-pr`; commit, push and open the PR only with explicit confirmation
- [x] 5.5 Follow-up after web PR #21 merges (delivered inside web PR #21 as tasks section 10 of `f18-document-triage`, 2026-12-10): fit the block into the triage detail with `key={documentId}` (so a new document resets the chosen destination), and add the block to the Playwright + axe test at 390 px with the keyboard only; until then that part of the 390 px scenario is covered only by the Vitest keyboard test (review M1, 2026-12-09)
