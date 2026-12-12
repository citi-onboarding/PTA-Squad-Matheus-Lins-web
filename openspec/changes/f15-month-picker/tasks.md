## 1. SDD

- [x] 1.1 Fill in `docs/tasks/month-picker/task.md` with `citi-task-spec` and settle its pending decisions
- [x] 1.2 Write the proposal, the `dashboard` delta spec, the design, and these tasks
- [x] 1.3 Run `openspec validate f15-month-picker --strict`

## 2. Red (`citi-tdd-cycle`)

- [x] 2.1 Developer writes the unit tests of the calendar helpers: the years of the listed months, the year of a month, and the twelve months of a year with their totals or unavailable
- [x] 2.2 Developer writes the Vitest + Testing Library + MSW tests from the scenarios (open and hide, year controls and their ends, months outside the history, month with R$ 0,00, pick a month with detail and address, table open, the chosen month again, arrows, edge of the year, another year by keyboard, Escape, focus back on the control), with API answers in the current format
- [x] 2.3 Developer writes the Playwright + axe test at 390, 768, 1024, and 1280 px (every month at least 24 by 24 px, no horizontal scrolling) and the keyboard path, with the API simulated
- [x] 2.4 Run the tests and confirm they fail for the expected reasons; rerun the F15 tests unchanged; typecheck clean
- [ ] 2.5 Checkpoint with the PM on the Red tests — not held before Green (user went on to Green on 2026-12-11); to record in `docs/changes/f15-month-picker.md`

## 3. Green

- [x] 3.1 Calendar helpers in `lib/month-view.ts`
- [x] 3.2 The calendar component (year, months, roving tab index, Escape, focus)
- [x] 3.3 The row of controls in the section, the table's open state lifted, and the pick count that recentres the table
- [x] 3.4 Run the new tests until they pass; rerun the F13 and F15 dashboard tests

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior; rerun the tests

## 5. Consolidation

- [x] 5.1 Check 390 px and keyboard-only use in the browser
- [x] 5.2 Run the gates with `citi-verify-scope`: `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`, and `openspec validate f15-month-picker --strict`
- [x] 5.3 Write `docs/changes/f15-month-picker.md` with `citi-close-change`, evaluate the ADR, update the indexes
- [x] 5.4 Review with `citi-review-change` and fix what belongs to this task
- [ ] 5.5 Prepare the pull request text with `citi-prepare-pr`
- [ ] 5.6 After the merge and after `f15-monthly-revenue` is archived, archive this change with explicit confirmation

## 6. Revision after the owner's trial (2026-12-11)

- [x] 6.1 Spec, design, proposal, and task: full width, four or two columns, capitalized names, glass months, the year's average tag, one panel at a time, the calendar stays open on pick, review findings (no chosen month, Shift+Tab, no listed month); run `openspec validate f15-month-picker --strict`
- [x] 6.2 Red: unit tests of the average comparison and capitalized names; integration tests of the tags, one panel at a time, staying open on pick, the year kept when a bar is chosen, no chosen month, four-month rows, and Shift+Tab; e2e for two and four columns; remove the tests of the first version's table recentring and closing on pick
- [x] 6.3 Green: the helpers, the calendar, and the section; remove the pick count from the table; rerun the tests
- [x] 6.4 Refactor; rerun the tests
- [x] 6.5 Rerun the gates, refresh the screenshots, and update `docs/changes/f15-month-picker.md`

## 7. The year in the tags and the average line (2026-12-11)

- [x] 7.1 Spec, design, proposal, and task: the tags name the shown year, a smaller regular-weight tag, the year's average below the months, a purple gradient behind the months (design D3), and the calendar following a month chosen on a bar (design D5); run `openspec validate f15-month-picker --strict`
- [x] 7.2 Red: unit test of the rounded average; integration tests of the tags with the year, the average line, and both following "Ano anterior"; e2e asserts the tag and the line
- [x] 7.3 Green: the average in `calendarYear`'s result, the tag text and type, and the line; rerun the tests
- [x] 7.4 Refactor; rerun the tests

## 8. Shorter tag and the previous year (2026-12-11)

- [x] 8.1 Spec, design, and task: the tag "Acima/Abaixo/Dentro do faturamento médio de 2026" in 10 px, and the change from the same month of the previous year (partial current month, no data, no revenue); run `openspec validate f15-month-picker --strict`
- [x] 8.2 Red: unit tests of the change from the previous year; integration tests of the new tag text and the comparison lines; e2e of the tag and a comparison
- [x] 8.3 Green: the comparison in `calendarYear`, the line under the revenue, and the tag text and size; rerun the tests
- [x] 8.4 Refactor; rerun the tests
