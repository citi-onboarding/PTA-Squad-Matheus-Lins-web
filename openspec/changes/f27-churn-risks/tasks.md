## 1. SDD

- [x] 1.1 Write the task, proposal, churn-risks spec, design, and tasks for F27 (US-004, US-027, RN-08, RN-13)
- [x] 1.2 Run `pnpm exec openspec validate f27-churn-risks --strict`

## 2. Red

- [ ] 2.1 Developer writes API and view tests: Zod validation of the list, the contact, and the `churnRisk` field of the customer detail and refresh; query parameters (`band` omitted for "Alto e médio", `sellerCode`, `segment`); contact body (trimmed note, blank as null); band labels and tones; seller, purchase, revenue, and contact display; filter options; contact error messages
- [ ] 2.2 Developer writes component and routing tests with MSW, in the #24 response shape, for every scenario: menu by role; seller and administrator refused without a request; list fields and order; band selector default and LOW; seller and segment options and filters; filters kept in the address; empty, no-match, and load-failure states with retry; contact from the list with and without a note, too-long note, failure keeping the note, not found; finance without the action; record block for HIGH and LOW, no block without a calculation, refreshed record; seller contact confirmation; manager and finance without the action in the record
- [ ] 2.3 Developer writes design-system tests for the `Textarea` (label, hint, counter, error)
- [ ] 2.4 Developer writes a Playwright + axe test for Clientes em risco and the record block at 390, 768, and 1280 px, including the keyboard path to record a contact
- [ ] 2.5 Add stubs with the final signatures that render nothing or reject with "Not implemented", so tests fail on assertions
- [ ] 2.6 Run the new unit and component tests and confirm they fail on assertions; the e2e runs at Consolidation
- [ ] 2.7 Checkpoint with the PM on the Red tests before Green

## 3. Green

- [ ] 3.1 Implement the schemas, API functions, query options, and the contact mutation in `src/features/churn-risks/`
- [ ] 3.2 Add `churnRisk` to the customer detail schema and the `risk` slot to the customer record
- [ ] 3.3 Implement the `Textarea` and document it and the churn band mapping in DESIGN.md
- [ ] 3.4 Implement the Clientes em risco page, its filters, the contact dialog, and the record block
- [ ] 3.5 Add the `churn-risks` page rule, the menu entry, the route with its address filters, and the record composition by role
- [ ] 3.6 Run `pnpm test` and confirm every test passes

## 4. Refactor

- [ ] 4.1 Remove duplication and clarify names without changing behavior
- [ ] 4.2 Run `pnpm typecheck`, `pnpm lint`, and `pnpm test` and confirm the suite stays green

## 5. Consolidation

- [ ] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [ ] 5.2 Check the screens in a real browser against the local API with sample risk data (`pnpm db:seed:churn` in the backend) at 390, 768, and 1280 px, keyboard only
- [ ] 5.3 Write `docs/changes/f27-churn-risks.md` from the template, evaluate the ADR, and update the index
- [ ] 5.4 Review the change with `citi-review-change` and against the task text and acceptance criteria, then open the pull request
