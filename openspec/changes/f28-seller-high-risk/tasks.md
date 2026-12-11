## 1. SDD

- [x] 1.1 Write the task, proposal, churn-risks spec delta, design, and tasks for F28 (US-028, RN-08), with the three decisions of 2026-12-09
- [x] 1.2 Run `pnpm exec openspec validate f28-seller-high-risk --strict`

## 2. Red

- [x] 2.1 Developer writes view tests for any new helper of the block (first five and the "Ver todos (N)" label, the block state from the three band answers)
- [x] 2.2 Developer writes routing tests with MSW, in the #24 response shape, for every scenario: block above the search for the seller, also with a search term; no block and no request for manager and finance; three customers with name, code, "Alto", reason, and date in the order returned; only what the API returns; customer opens the record; seven collapse to five, "Ver todos (7)", "Mostrar menos"; five without a control; empty message when medium or low exist; no block when the three bands are empty; no medium or low request when high has customers; failure notice with the search still working; "Tentar de novo" shows the customers
- [x] 2.3 Developer writes a Playwright + axe test for the block on `/clientes` at 390, 768, and 1280 px, with long name and reason and the keyboard path through the links and "Ver todos"
- [x] 2.4 Add stubs with the final signatures (the block renders nothing, the `highlights` slot is accepted but not rendered), so tests fail on assertions
- [x] 2.5 Run the new tests and confirm they fail on assertions; the e2e runs at Consolidation
- [x] 2.6 Checkpoint with the PM on the Red tests before Green (held; confirmed by the PM on 2026-12-11)

## 3. Green

- [x] 3.1 Render the `highlights` slot between the title and the search form of the customer search page
- [x] 3.2 Implement the seller high-risk block with the chained band queries, the list, the expand control, the empty message, and the failure notice
- [x] 3.3 Compose the block in the `/clientes` route for the seller only
- [x] 3.4 Run `pnpm test` and confirm every test passes

## 4. Refactor

- [x] 4.1 Remove duplication and clarify names without changing behavior
- [x] 4.2 Run `pnpm typecheck`, `pnpm lint`, and `pnpm test` and confirm the suite stays green

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Check the block in a real browser against the local API with sample risk data (`pnpm db:seed:churn` in the backend) at 390, 768, and 1280 px, keyboard only
- [x] 5.3 Write `docs/changes/f28-seller-high-risk.md` from the template, evaluate the ADR, and update the index
- [ ] 5.4 Review the change with `citi-review-change` and against the task text and acceptance criteria, then open the pull request
- [ ] 5.5 After merge, with explicit confirmation and after `f27-churn-risks` is archived, archive this change and update the indexes

## 6. Manual check fix: badge in the same place

- [x] 6.1 Update the narrow-screen requirement and the design: the band badge keeps the same place, at the end of the first line, whatever the name length; run `pnpm exec openspec validate f28-seller-high-risk --strict`
- [x] 6.2 Red: the e2e test mixes short and long names and expects, at 390, 768, and 1280 px, every badge with the same right edge and its top on the first line of the name; run it and confirm it fails on that assertion
- [x] 6.3 Green: lay out the first line of each item as name and code in a wrapping column and the badge in a column of its own at the end; run the e2e and the route tests

## 7. PR #23 review fixes (F28 / US-028)

- [x] 7.1 Specify long-code wrapping and keyboard navigation through newly revealed customers.
- [x] 7.2 Prove the overflow and keyboard regressions in Playwright Red.
- [x] 7.3 Fix both regressions and rerun the same scenarios in Green.
- [x] 7.4 Check for necessary refactoring, run the verification gates, and record the results in the change summary.
