## 1. SDD

- [x] 1.1 Write the task, proposal, contracts spec, design, and tasks for F21 (US-021, EP-09, RN-08, RN-11)
- [x] 1.2 Run `pnpm exec openspec validate f21-contracts --strict`

## 2. Red

- [x] 2.1 Developer writes unit tests for the contract view: calendar date formatting, the four state labels and tones
- [x] 2.2 Developer writes component tests with MSW for every scenario: deadline order and fields, the four states, the 6 sample contracts, state and customer filters sent to the API and kept in the address, empty with and without filters, loading, error and "Tentar de novo", seller denied without a request, API 403
- [x] 2.3 Developer writes a test for the `Select` control (label, options, keyboard change)
- [x] 2.4 Developer writes a Playwright + axe test for `/contratos` at 1280 px and 390 px with fictional contracts
- [x] 2.5 Add stubs with the final signatures, so tests fail on assertions; run them and confirm they fail

## 3. Green

- [x] 3.1 Implement the schema, API call, query options, and contract view
- [x] 3.2 Implement the `Select` control and the contracts page with its states
- [x] 3.3 Replace the `/contratos` placeholder route
- [x] 3.4 Add the contract status rows and the `Select` entry to `DESIGN.md`
- [x] 3.5 Run `pnpm test` and the e2e test and confirm every test passes

## 4. Refactor

- [x] 4.1 Remove duplication and clarify names without changing behavior
- [x] 4.2 Run `pnpm test` and confirm the suite stays green

## 5. Consolidation

- [x] 5.1 Check the page in a real browser against the local API at 390 px and by keyboard only
- [x] 5.2 Run `pnpm format:check` on changed files, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.3 Write `docs/changes/f21-contracts.md` from the template, evaluate the ADR, and update the index
- [x] 5.4 Review the change with `citi-review-change` and against the task text and acceptance criteria
