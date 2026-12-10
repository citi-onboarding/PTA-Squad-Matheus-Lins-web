## 1. SDD

- [x] 1.1 Fill in `docs/tasks/history-load-raw-row/task.md`
- [x] 1.2 Write the proposal, the `history-load-report` delta spec and these tasks
- [x] 1.3 Run `openspec validate f12-history-load-raw-row --strict`
- [x] 1.4 Obtain explicit approval of the SDD and the Red plan

## 2. Red

- [x] 2.1 Developer writes the Vitest + MSW tests: dialog with `rawRow`, dialog without it
- [x] 2.2 Developer updates the Playwright test at 390 px with a long `rawRow`
- [x] 2.3 Run the tests and confirm they fail for the expected reasons
- [x] 2.4 Obtain explicit Green approval
- [ ] 2.5 Checkpoint with the PM on the Red tests

## 3. Green

- [x] 3.1 Type, schema and dialog; run the tests until they pass

## 4. Refactor

- [x] 4.1 Improve without changing behavior; rerun the tests

## 5. Consolidation

- [x] 5.1 Check in a real browser against the local API at 390 px and keyboard only (Docker)
- [x] 5.2 Run the gates with `citi-verify-scope`
- [x] 5.3 Run `citi-close-change` and `citi-review-change`
- [ ] 5.4 Run `citi-prepare-pr`; open the PR against `develop` only with explicit confirmation
