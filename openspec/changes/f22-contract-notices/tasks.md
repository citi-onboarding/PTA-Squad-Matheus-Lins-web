## 1. SDD

- [x] 1.1 Fill in `docs/tasks/contract-notices/task.md` with `citi-task-spec`
- [x] 1.2 Write the proposal, the `contracts` delta spec, the design, and these tasks with `openspec-propose`
- [x] 1.3 Run `openspec validate f22-contract-notices --strict`
- [x] 1.4 Obtain explicit approval of the SDD and the Red plan

## 2. Red (`citi-tdd-cycle`)

- [x] 2.1 Developer writes the Vitest + Testing Library + MSW tests from the scenarios: banner singular, plural, empty and other roles (no request); page rows, overdue text, empty, error and retry, access denied; handling with and without a note, 201 confirmation and count, 409, other errors, note over 500
- [x] 2.2 Developer writes the Playwright + axe test at 390 px and keyboard only, with the API simulated
- [x] 2.3 Run the tests and confirm they fail for the expected reasons; typecheck clean
- [x] 2.4 Review the Red evidence and obtain explicit Green approval
- [ ] 2.5 Checkpoint with the PM on the Red tests

## 3. Green

- [x] 3.1 Types, API functions, query and mutation, banner, page, route, MSW default handlers
- [x] 3.2 Run the new tests until they pass; update tests that the new banner or route affects
- [x] 3.3 Review the Green evidence and obtain explicit Refactor approval

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior; rerun the tests

## 5. Consolidation

- [x] 5.1 Check in a real browser against the local API at 390 px and keyboard only (Docker)
- [x] 5.2 Run the gates with `citi-verify-scope`: `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.3 Screenshots at 390, 768 and 1280 px with fictional data
- [x] 5.4 Write `docs/changes/f22-contract-notices.md` with `citi-close-change`, evaluate the ADR, update the indexes
- [x] 5.5 Review with `citi-review-change` and fix what belongs to this task
- [ ] 5.6 Prepare the pull request with `citi-prepare-pr`; commit, push, and open it after confirmation, after the backend PR
- [ ] 5.7 After merge, archive (after `f21-contracts`), mark the change doc shipped, update the indexes

## 6. Review corrections (citi-review-change, 2026-12-09)

- [x] 6.1 Update the spec (banner on error, 403 on the page, order, medium and
      wide screens, 400 and other failures on handling) and design D2–D6.
- [x] 6.2 Red: the banner hides on a queue error; the page shows the access
      message on a 403; the dialog shows the limit message on a 400.
- [x] 6.3 Green: the 403 and 400 messages; `parseAbsolute` for `handledAt`.
- [x] 6.4 Refactor: the banner receives `sessionKey` and `isManager` from the
      layout instead of importing the `auth` feature; rerun the affected gates
      and update the evidence and the change document.
