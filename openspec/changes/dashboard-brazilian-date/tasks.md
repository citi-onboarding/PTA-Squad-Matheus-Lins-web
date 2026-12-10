## 1. SDD

- [x] 1.1 Fill in the task with `citi-task-spec` (presented in the conversation)
- [x] 1.2 Write the proposal, the `dashboard` delta spec, the design, and these tasks with `openspec-propose`
- [x] 1.3 Run `openspec validate dashboard-brazilian-date --strict`

## 2. Red (`citi-tdd-cycle`)

- [x] 2.1 Developer writes the Vitest + Testing Library tests from the scenarios: typed date with mask, partial date, date that does not exist, date after today, the chosen day in the field after a button and from the address
- [x] 2.2 Developer updates the Playwright + axe test to type the date as dd/mm/yyyy and expect the field to read it so
- [x] 2.3 Run the tests and confirm they fail for the expected reasons; typecheck clean
- [ ] 2.4 Checkpoint with the PM on the Red tests

## 3. Green

- [x] 3.1 `maskBrazilianDate` and `parseBrazilianDate` in the week helpers; the text field and its messages in the week navigation
- [x] 3.2 Run the tests until they pass

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior; rerun the tests

## 5. Consolidation

- [x] 5.1 Run the gates with `citi-verify-scope`: `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e e2e/commercial-dashboard.spec.ts`
- [x] 5.2 Check in a real browser against the local API at 390 px and by keyboard only
- [x] 5.3 Write `docs/changes/dashboard-brazilian-date.md` with `citi-close-change`, evaluate the ADR, update the index
- [x] 5.4 Review with `citi-review-change` and fix what belongs to this task
- [x] 5.5 Prepare the pull request with `citi-prepare-pr`; commit, push, and open it after confirmation
