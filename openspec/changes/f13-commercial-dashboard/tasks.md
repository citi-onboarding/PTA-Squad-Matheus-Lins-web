## 1. SDD

- [x] 1.1 Fill in `docs/tasks/commercial-dashboard/task.md` with `citi-task-spec`
- [x] 1.2 Write the proposal, the `dashboard` spec, the design, and these tasks with `openspec-propose`
- [x] 1.3 Run `openspec validate f13-commercial-dashboard --strict`

## 2. Red (`citi-tdd-cycle`)

- [x] 2.1 Developer writes the Vitest + Testing Library + MSW tests from the scenarios (access, revenue and comparison, week choice, sellers and states, overdue list and filter, loading and failures), with API answers in the format of #22
- [x] 2.2 Developer writes the Playwright + axe test at 390, 768, and 1280 px and the keyboard test, with the API simulated
- [x] 2.3 Run the tests and confirm they fail for the expected reasons; typecheck clean
- [ ] 2.4 Checkpoint with the PM on the Red tests

## 3. Green

- [x] 3.1 Types, API functions, query options, week helpers, components, route, and the `/painel` route
- [x] 3.2 Run the new tests until they pass; update the tests that expected the under-construction page

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior; rerun the tests

## 5. Consolidation

- [x] 5.1 Run the gates with `citi-verify-scope`: `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.2 Screenshots at 390, 768, and 1280 px with fictional data
- [x] 5.3 Write `docs/changes/f13-commercial-dashboard.md` with `citi-close-change`, evaluate the ADR, update the indexes
- [x] 5.4 Review with `citi-review-change` and fix what belongs to this task
- [x] 5.5 Prepare the pull request with `citi-prepare-pr`; commit, push, and open it after confirmation

## 6. Review fixes (`citi-review-change`)

- [x] 6.1 Update the spec (403 of either request, future week in the address, one-line note, loading, keyboard with Tab) and the design; run `openspec validate --strict`
- [x] 6.2 Red: tests for the overdue 403, the future week, the loading indicators, the Tab-only keyboard path, and the v2 screens e2e on the real dashboard
- [x] 6.3 Green: default dashboard answers in the shared MSW handlers and the v2 screens e2e, the overdue 403, the future week ignored
- [x] 6.4 Rerun the gates with `citi-verify-scope` and update the change document with `citi-close-change`
