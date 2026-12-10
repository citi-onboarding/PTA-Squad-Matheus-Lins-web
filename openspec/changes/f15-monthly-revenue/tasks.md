## 1. SDD

- [x] 1.1 Fill in `docs/tasks/monthly-revenue/task.md` with `citi-task-spec` and settle its pending decisions
- [x] 1.2 Write the proposal, the `dashboard` delta spec, the design, and these tasks with `openspec-propose`
- [x] 1.3 Run `openspec validate f15-monthly-revenue --strict`

## 2. Red (`citi-tdd-cycle`)

- [x] 2.1 Developer writes the unit tests of the month helpers: `YYYY-MM` check, `jan/2025` and `Agosto de 2026` labels, the bar's accessible name, and the last month with revenue
- [x] 2.2 Developer writes the Vitest + Testing Library + MSW tests from the scenarios (access and 403 of either route, one bar per month and R$ 0,00, last sync, equivalent table, choosing a month from a bar and from the table, the address with week and seller, the unknown month, no month with revenue, sellers and categories adding up, empty month, keyboard, loading, and failures), with API answers in the format of backend PR #36
- [x] 2.3 Developer writes the Playwright + axe test at 390, 768, and 1280 px (every bar visible, no horizontal scrolling) and the keyboard path, with the API simulated
- [x] 2.4 Run the tests and confirm they fail for the expected reasons; typecheck clean
- [ ] 2.5 Checkpoint with the PM on the Red tests — not held before Green; recorded in `docs/changes/f15-monthly-revenue.md`

## 3. Green

- [x] 3.1 Zod schemas, API functions, and query options of both routes
- [x] 3.2 Month helpers, the section "Evolução", the bars, the equivalent table, and the month detail
- [x] 3.3 The page (`month` filter, 403 of the new routes) and the route component (`mes`)
- [x] 3.4 The `barup` keyframe; a default answer of the monthly list (no month, so the detail is never asked) in the shared MSW handlers, and both routes in the v2 screens e2e
- [x] 3.5 Run the new tests until they pass; rerun the F13 dashboard tests

## 4. Refactor

- [x] 4.1 Share the revenue table between the week and the month detail; improve structure without changing behavior; rerun the tests

## 5. Consolidation

- [x] 5.1 Run the gates with `citi-verify-scope`: `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/f15-monthly-revenue.md` with `citi-close-change`, evaluate the ADR, update the indexes
- [ ] 5.3 Review with `citi-review-change` and fix what belongs to this task
- [ ] 5.4 Prepare the pull request text with `citi-prepare-pr`; it is merged after backend PR #36
- [ ] 5.5 After the merge and after `f13-commercial-dashboard` is archived, archive this change with explicit confirmation

## 6. Narrow screens (target size, 2026-12-10)

- [x] 6.1 Spec and design: horizontal bars below 1024 px, every bar at least 24 by 24 px, labels outside the buttons; run `openspec validate f15-monthly-revenue --strict`
- [x] 6.2 Red: the e2e asserts every bar at least 24 by 24 px and no horizontal scrolling (replacing the viewport-height check), and the horizontal-bars scenario at 390 px
- [x] 6.3 Green: horizontal rows below 1024 px with `grow`; rerun the unit, integration, and e2e tests

## 7. Layout by measured width (2026-12-10)

- [x] 7.1 Spec and design: standing bars only when each is at least 28 px wide; run `openspec validate f15-monthly-revenue --strict`
- [x] 7.2 Red: unit test of the layout rule; e2e at 1024 px with 24 and 25 months, and standing bars at 1280 px
- [x] 7.3 Green: the measured width decides the layout; rerun the tests
- [x] 7.4 Rerun the gates and update `docs/changes/f15-monthly-revenue.md`

## 8. Review fixes, reference lines, and semesters (2026-12-10)

- [x] 8.1 Spec and design: month format validated, bars follow the motion preference, value reference lines, the table by semester; run `openspec validate f15-monthly-revenue --strict`
- [x] 8.2 Red: unit tests of the ticks, the short amounts, and the semesters; integration tests of the month format, motion off, the lines, and the semester pages; e2e with the lines and the paged table at 390, 768, 1024, and 1280 px
- [x] 8.3 Green: the Zod month check, motion-aware bars, the reference lines, and the semester pages; rerun the tests
- [x] 8.4 Refactor; rerun the tests
- [x] 8.5 Rerun the gates and update `docs/changes/f15-monthly-revenue.md`
