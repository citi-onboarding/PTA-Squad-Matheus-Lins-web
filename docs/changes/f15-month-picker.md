---
change_id: f15-month-picker
date: 2026-12-11
status: in-progress
owners: [FlavioNorberto]
tags: [f15, us-015, rn-13, dashboard]
related_adrs: []
openspec_change: openspec/changes/f15-month-picker/
---

# Choose the month of the revenue evolution in a calendar

## Objective

To reach an old month of "Evolução" on `/painel`, the manager had to press
"Semestre anterior" several times. In the assisted session of 2026-12-11 she
asked for a calendar to pick the month and year directly (US-015, card #45).
This change adds a calendar of months next to "Ver como tabela", which also
shows how each month compares with its year's average and with the same month
of the previous year.

## Change made

- `lib/month-view.ts`:
  - `yearOf` and `yearsOf` give the years of the listed months.
  - `calendarYear` gives the twelve months of a year. Each month has its
    capitalized name, its listed total or none, how it compares with the
    year's average (`versusAverage`), and how it compares with the same month
    of the previous year (`lastYear`).
  - `averageOfYear` gives the year's average, rounded to the cent.
  - `lastYearText` writes the comparison with the previous year.
  - Months are still split as text, never parsed as dates.
- `components/month-calendar.tsx` (new):
  - **Layout:** a panel with the design system's `aurora` gradient. It holds
    "Ano anterior", the year, "Próximo ano", the twelve month cards, and the
    line "O faturamento médio do ano de 2026 é de R$ …".
  - **Month cards:** each card sits on the KPI tiles' glass and shows its
    name, its revenue, the comparison with the previous year, and the tag for
    the year's average. The cards are in two columns below 768 px and four from
    768 px.
  - **Months the API did not list** are native `disabled` buttons with their
    names only.
  - **Keyboard:** the months are one Tab stop (roving tab index). The arrow
    keys move one month or one row (two or four months, by
    `useMediaQuery("(min-width: 768px)")`), skip unavailable months, and stop
    at the edges of the year.
  - **Closing and focus:** Escape closes the calendar, and opening it focuses
    the chosen month.
  - **Year buttons:** at the ends of the history they carry `aria-disabled`,
    so the button just pressed keeps the focus.
  - **Shown year:** it follows the chosen month. A year turned by hand is kept
    only while the chosen month is the same.
- `components/monthly-evolution.tsx`:
  - "Ver como tabela" and "Ver como calendário" share one row. One state says
    which panel is open (none, the table, or the calendar), so the table and
    the calendar are never open together.
  - Picking a month calls the same `onChoose` as a bar, and the calendar
    stays open.
  - Without any listed month, the calendar control is not shown.
- `components/month-table.tsx` receives its open state from the section. Its
  paging is unchanged from F15.
- There is no new request, no new dependency, and no change to the address or
  to the API contract.

## Resulting behavior

- "Ver como calendário" opens the calendar on the chosen month's year (or the
  last listed year) across the section's width, and hides an open table.
  "Ver como tabela" does the reverse.
- Each listed month shows:
  - its name ("Janeiro") and its revenue in reais (RN-13);
  - under the revenue, the change from the same month of the previous year,
    for example "+150,0% vs. ago/2025" in green or "-3,0% vs. fev/2025" in red;
  - a tag: green "Acima do faturamento médio de 2026", red "Abaixo …", or
    grey "Dentro …".
- The tag fits on one line at 1280 px and wraps at 390, 768, and 1024 px.
- The last listed month, still open, is compared with the whole previous-year
  month and marked "(parcial)".
- Without a previous-year month (all of 2025) the line reads "Sem dados de
  2024". With R$ 0,00 in that month it reads "Sem faturamento em mar/2025".
- The year's average uses every listed month of that year, the current month
  included. The comparison is exact in cents. Below the months the calendar
  reads "O faturamento médio do ano de 2026 é de R$ …", rounded to the cent.
- "Ano anterior" and "Próximo ano" move between the listed years, and do
  nothing at the ends.
- Months outside the listed history show their name only and cannot be picked.
  A month with R$ 0,00 can be picked.
- Picking a month chooses it as its bar does:
  - its detail by seller and by category is shown;
  - its bar is marked;
  - `?mes=YYYY-MM` goes into the address, with the week and the seller kept;
  - the calendar stays open with the month marked and focused.
- Choosing a bar while the calendar is open moves the calendar to that month's
  year.
- Keyboard: Tab reaches the chosen month, the arrows move between months,
  Shift+Tab reaches the year controls, Enter picks, and Escape closes and
  returns the focus to "Ver como calendário".
- At 390, 768, 1024, and 1280 px every month is at least 24 by 24 px. There is
  no horizontal page scrolling, and axe finds no violation.

Screenshots, from the e2e mocks (fictional data):

- [2026 opened by keyboard, 1280 px](assets/f15-month-picker/calendar-2026-keyboard-1280.png)
- [March 2025 picked, with the detail below, 1280 px](assets/f15-month-picker/calendar-2025-picked-march-1280.png)
- [2026 at 390 px, two columns, focus on Setembro](assets/f15-month-picker/calendar-2026-keyboard-390.png)

## Impact

- **Routes and navigation:** none. `/painel` keeps `semana`, `vendedor`, and
  `mes`.
- **API:** none. The calendar reads the `GET /dashboard/monthly-revenue`
  answer that the section already loads.
- **Components:** only the `dashboard` feature. The table's toggle moved into
  the section's row of controls, with the same name and behavior, and only one
  of the table and the calendar is open at a time.
- **Card criterion:** the card asked that an open table move to the semester
  of a month picked in the calendar. That no longer applies, because the table
  and the calendar are never open together; the task owner decided this on
  2026-12-11 after trying the first version. **The PM is to be told.**
- **Layout:** with the table closed, the section no longer keeps an empty grid
  item below the controls.
- **Security and access:** none. The data is read only, and access is still
  MANAGER and FINANCE (RN-08).
- **Compatibility and risk:** low. The F13 and F15 tests ran unchanged and
  green throughout.

## Validations executed

Run on 2026-12-11 on branch `feat/f15-month-picker` (base `develop` at
`bacaca6`), on Node 24.21.0, because Node 22 is not installed on this machine.
CI runs Node 22.

| Gate     | Command                                       | Result                                                                                                                                                                                                                                                                                                                |
| -------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Format   | `pnpm format:check`                           | `All matched files use Prettier code style!`                                                                                                                                                                                                                                                                          |
| Verify   | `pnpm verify`                                 | exit 0: `Test Files 78 passed (78)`, `Tests 1271 passed (1271)`, `Totals: 30 passed, 0 failed (30 items)`, `✓ 7 skills citi-*`, `✓ 6 skills openspec-*`                                                                                                                                                               |
| Build    | `pnpm build`                                  | exit 0, `✓ built in 2.57s` (the existing >500 kB chunk warning)                                                                                                                                                                                                                                                       |
| Coverage | `pnpm test:coverage`                          | exit 1, `7 failed \| 1264 passed`. All 7 are in other features: F01 `admin.test.tsx` and `auth-flow.test.tsx`, and F09 `order-tracking.test.tsx`. Six are `Test timed out in 5000ms` and one is a `findBy` wait, with the dev API and portal running. Those files pass alone (`124 passed`) and are not changed here. |
| Coverage | `pnpm test:coverage --testTimeout=20000`      | exit 0, `Tests 1271 passed (1271)`, `All files 95.5 \| 93.27 \| 97.03 \| 96.53`; `month-calendar.tsx 96.51 \| 93.54 \| 100 \| 100`, `month-table.tsx 95.23 \| 89.47 \| 100 \| 100`, `month-view.ts 100 \| 92.85 \| 100 \| 100`                                                                                        |
| E2E      | `pnpm test:e2e`                               | exit 0, `148 passed`, `2 skipped` (the existing `admin-backend.spec.ts` skip)                                                                                                                                                                                                                                         |
| OpenSpec | `openspec validate f15-month-picker --strict` | `Change 'f15-month-picker' is valid`                                                                                                                                                                                                                                                                                  |

TDD evidence, by round. Each Red e2e ran on `vite build` with `vite preview`,
because `pnpm build` typechecks the Red tests:

| Round                                  | Phase            | Command                                                                                                                                           | Result                                                                                                                                   |
| -------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1. First calendar                      | Red              | `pnpm exec vitest run src/features/dashboard/__tests__/dashboard-month.test.ts src/app/monthly-revenue.test.tsx`; `playwright test -g "calendar"` | `19 failed \| 80 passed (99)`; `5 failed` (no "Ver como calendário")                                                                     |
|                                        | Green            | same; `pnpm test:e2e -g "F15"`                                                                                                                    | `99 passed`; `11 passed`                                                                                                                 |
|                                        | Refactor         | dashboard + architecture; `test:e2e -g "F1[35]"`                                                                                                  | `133 passed`; `16 passed`                                                                                                                |
| 2. After the owner's trial (§6)        | Red              | same Vitest; `playwright test -g "calendar"`                                                                                                      | `20 failed \| 86 passed (106)` (lower-case names, no tags, table still open, control without months); `5 failed` (3 columns, not 2 or 4) |
|                                        | Green            | same; `test:e2e -g "F1[35]"`; full Vitest                                                                                                         | `106 passed`; `16 passed`; `1257 passed` (one F13 timeout in the first full run, 28/28 alone)                                            |
|                                        | Refactor         | dashboard + architecture; `test:e2e -g "F1[35]"`                                                                                                  | `140 passed`; `16 passed`                                                                                                                |
| 3. Year in the tags, average line (§7) | Red              | same Vitest; e2e                                                                                                                                  | `7 failed \| 103 passed (110)` (`averageOfYear is not a function`, "anual", no following); `4 failed`                                    |
|                                        | Green / Refactor | same; `test:e2e -g "F1[35]"`; full Vitest                                                                                                         | `110 passed`; `16 passed`; `1261 passed` / `144 passed`; `16 passed`                                                                     |
| 4. Shorter tag, previous year (§8)     | Red              | same Vitest; e2e                                                                                                                                  | `14 failed \| 106 passed (120)` (old tag text, no `lastYear`, `lastYearText is not a function`); `4 failed`                              |
|                                        | Green / Refactor | same; `test:e2e -g "F1[35]"`; full Vitest                                                                                                         | `120 passed`; `16 passed`; `1271 passed` / `154 passed`; `16 passed`                                                                     |

**Review (`citi-review-change`, 2026-12-11), fixed in this branch:**

- **The keyboard test of "Another year by keyboard" ended on Fevereiro**
  instead of the spec's Março. It now goes up four rows to Abril and left to
  Março.
- **The design's example of a month's accessible name still had the first tag
  text.** It now gives the current one.
- **The 10 px tag is below `DESIGN.md`'s 12 px minimum.** It is kept as an
  explicit exception approved by the task owner (design D7).
- **The one-line tag at 1280 px had no check.** The e2e now asserts that every
  tag there is under 24 px tall.

After the fixes, these checks ran:

- `pnpm format:check`, `tsc --noEmit`, and `pnpm lint`: clean.
- `pnpm test:e2e -g "F1[35]"`: `16 passed`.
- `pnpm exec vitest run`: `1271 passed` on the third run. The first run had
  `2 failed` and the second `1 failed`, always F13 "offers a retry when the
  overdue list fails" and once MR2-08 `truck-transition`, with the dev API and
  portal running. Both files pass alone, 32 of 32 in each of two runs, and
  this change does not touch them.

**Process note:** the Red checkpoint with the PM (task 2.5) was not held before
Green; the task owner went on to Green on 2026-12-11. The Red tests are listed
above for the PM to acknowledge in review.

## Related artifacts

- Task: [`docs/tasks/month-picker/task.md`](../tasks/month-picker/task.md)
- Proposal: [`proposal.md`](../../openspec/changes/f15-month-picker/proposal.md)
- Spec: [`specs/dashboard/spec.md`](../../openspec/changes/f15-month-picker/specs/dashboard/spec.md)
- Design: [`design.md`](../../openspec/changes/f15-month-picker/design.md) (D1–D8)
- Tasks: [`tasks.md`](../../openspec/changes/f15-month-picker/tasks.md)
- Previous change: [`f15-monthly-revenue`](f15-monthly-revenue.md) (web PR #27)
- ADR: Not applicable. The calendar is a component inside the `dashboard`
  feature that reuses the chosen month and the API answer as they are. It does
  not change a system boundary or a data contract, adds no dependency or
  provider, and sets no security, privacy, or compatibility invariant. The
  one-panel state is local to the section and reversible.

## Usage

On `/painel`, as the manager or finance, press "Ver como calendário" under the
chart of "Evolução", go to the year, and pick the month.

## Implementation notes

- The months have no `aria-label`. Their own text ("Março R$ 30.000,00 Sem
  dados de 2024 Abaixo do faturamento médio de 2025") is the accessible name,
  and the year heading labels the group. This keeps axe's
  `label-content-name-mismatch` from firing, which the bars had to avoid in
  F15.
- The current month is the last month the API lists. No browser clock is read.
- Comparing the current month with the same days of the previous year, and a
  detail of the month by day or by order, would need daily revenue, which no
  route serves. Both were discussed with the task owner and left out.
- Archive after `f15-monthly-revenue`, whose requirements this change extends,
  with its own confirmation.
