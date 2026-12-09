## 1. SDD

- [x] 1.1 Fill in `docs/tasks/history-load-report/task.md`
- [x] 1.2 Write the proposal, the `history-load-report` spec, the design, and these tasks
- [x] 1.3 Run `openspec validate f12-history-load-report --strict`

## 2. Red

- [x] 2.1 Developer writes the Vitest + Testing Library + MSW tests for the page (access, blocks, empty state, filters, pages, issue dialog, errors)
- [x] 2.2 Developer writes the Playwright + axe test at 390, 768, and 1280 px with the API simulated
- [x] 2.3 Run the tests and confirm they fail for the expected reasons; typecheck clean
- [ ] 2.4 Checkpoint with the PM on the Red tests

## 3. Green

- [x] 3.1 Types, API functions, query options, components, route, menu item
- [x] 3.2 Run the new tests until they pass

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior; rerun the tests

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Screenshots at 390, 768, and 1280 px with fictional data
- [x] 5.3 Write `docs/changes/f12-history-load-report.md`, evaluate the ADR, update the indexes
- [x] 5.4 Review with `citi-review-change` and fix what belongs to this task
- [x] 5.5 Prepare the pull request with `citi-prepare-pr`; commit, push, and open it after confirmation

## 6. Review fixes

- [x] 6.1 Update the spec (Recife date format, only the current menu item, counts never overlap, failed request, no match, labelled cards and 44 px controls); run `openspec validate --strict`
- [x] 6.2 Red: tests for the date format, the labelled cards, and the 44 px "Ver"
- [x] 6.3 Green: the shared date helpers, `Button` for "Ver", labelled issue cards
- [x] 6.4 Rerun the gates with `citi-verify-scope`, new screenshots at 390, 768, and 1280 px, and update the change document with `citi-close-change`

## 7. PM review fixes (2026-12-08)

- [x] 7.1 Merge `main` into the branch (no conflict; `Dockerfile` only)
- [x] 7.2 Spec: the result of the latest run in Portuguese, with a scenario; run `openspec validate --strict`
- [x] 7.3 Red: "shows the result of each file's latest run in Portuguese"; Green: `formatRunResult` in the file block
- [x] 7.4 Rerun the gates and update the change document
