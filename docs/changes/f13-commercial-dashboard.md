---
change_id: f13-commercial-dashboard
date: 2026-12-07
status: in-progress
owners: [thiagoac07]
tags: [f13, f14, us-013, us-014, rn-13, rn-17, dashboard]
related_adrs: [ADR-0004]
openspec_change: openspec/changes/f13-commercial-dashboard/
---

# Commercial dashboard

## Objective

The manager built the weekly report by hand, and `/painel`, her home and
finance's, was an under-construction page. Task #23 (F13 and F14, US-013 and
US-014) shows the report ready on `/painel`, reading the two routes of the
backend task #22.

## Change made

- New feature `src/features/dashboard/`: Zod types of
  `GET /dashboard/weekly-revenue` and `GET /dashboard/overdue-customers`, the
  API calls, query options keyed by session and week or seller, week and money
  helpers, and the components:
  - `KpiTiles`: "Faturamento da semana" (the hero tile), "Semana anterior",
    "Diferença", and "Variação";
  - `WeekNavigation`: "Semana anterior", "Próxima semana", and the date field
    "Escolher semana";
  - `WeekRevenue`: the week's dates, the last synchronization, the tiles, and
    the tables by seller and by state;
  - `OverdueCustomers`: "Clientes em atraso" with the seller filter and links
    to the customer record;
  - `DashboardPage`: the page and its loading, error, and no-access states.
- `src/app/routes/dashboard-routes.tsx` keeps `?semana=` and `?vendedor=` in
  the address; `router.tsx` renders it on `/painel` instead of the
  under-construction page.
- The shared `Input` accepts `type="date"` and `max`.

## Resulting behavior

- The manager and finance open "Painel" and see the current week's dates
  ("Semana de 07/12/2026 a 13/12/2026"), the time of the last ERP
  synchronization, and four tiles: the week's revenue, the previous week's, the
  difference in R$ with its sign, and the variation in % with one decimal.
  Positive values read green and negative ones red, always with the sign.
- When the previous week had no revenue, "Variação" says "Sem base para %";
  without any synchronization, "ERP ainda não sincronizado".
- "Semana anterior", "Próxima semana" (disabled on the current week), and
  "Escolher semana" (up to today) change every number; the week stays in the
  address after a reload or an error. These controls stay, with the focus,
  while a week loads or fails, and a date can be typed by keyboard.
- Revenue by seller and by state, largest first; a week without revenue says
  "Nenhum faturamento nesta semana."
- "Clientes em atraso": name (a link to the customer record), code, seller,
  overdue amount, number of receivables, and most days late, the most days late
  first; filtered by seller; "Nenhum cliente em atraso." when empty.
- A failed request shows the design-system alert with "Tentar de novo" in its
  block; a seller, the administrator, or an API 403 sees "Você não tem acesso a
  esta página".
- At 390 px the tiles stack and the tables are labelled cards, without
  horizontal page scrolling.

## Impact

- **Routes and navigation:** `/painel` shows the dashboard; the menu item and
  the role rule (MANAGER, FINANCE) were already there.
- **Components:** the shared `Input` gains an optional `type="date"` and `max`;
  existing uses are unchanged.
- **API:** reads the two routes of task #22 (merged); no backend change.
- **Existing tests:** the shared MSW handlers answer the two dashboard routes
  with a quiet week, so the tests of other screens that open `/painel` (sign-in
  home, truck transition) render the dashboard instead of its error state; the
  v2 screens e2e checks the loaded dashboard ("dashboard" instead of "under
  construction").
- No new dependency or environment variable.

## Validations executed

All on 2026-12-07, Windows, Node 26 (`NODE_OPTIONS=--no-experimental-webstorage`).

| Phase    | Command                                                         | Result                                                                                                                  |
| -------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Spec     | `pnpm exec openspec validate f13-commercial-dashboard --strict` | `Change 'f13-commercial-dashboard' is valid`                                                                            |
| Red      | `pnpm exec vitest run src/app/commercial-dashboard.test.tsx`    | `Tests 17 failed \| 2 passed (19)`: every failure `Unable to find…`; the two passing are the existing seller/admin rule |
| Red      | `pnpm exec playwright test e2e/commercial-dashboard.spec.ts`    | `4 failed`: "Semana de 07/12/2026 a 13/12/2026" not found                                                               |
| Green    | the two commands above                                          | `Tests 19 passed (19)`; `4 passed` (after the date field kept its draft and the e2e looked for the visible link)        |
| Refactor | `pnpm typecheck`; the two files                                 | exit 0; `Tests 19 passed (19)`; `4 passed`                                                                              |
| Fix      | e2e "keeps the note without a percentage on one line"           | Red `Expected: < 1.5` `Received: 2`; Green `Tests 19 passed (19)`, `5 passed`                                           |
| Gates    | `pnpm format:check`                                             | `All matched files use Prettier code style!` (after Prettier on six files of this change)                               |
| Gates    | `pnpm exec vitest run --maxWorkers=2`; `pnpm test:e2e`          | `Tests 632 passed (632)`; `99 passed (2.0m)`                                                                            |

### Review fixes (`citi-review-change`, 2026-12-07)

The review found: tests of other screens opening `/painel` without answers for
the dashboard routes (they passed only because the heading renders before the
data, and the v2 screens e2e checked the error state); a 403 of the overdue list
shown as "Tentar de novo" instead of no access (design D6); and the one-line
note test without a scenario. Also fixed from its remarks: a future week in the
address, and the keyboard test reaching controls with `focus()` instead of Tab.
The spec and the design were updated first.

| Phase    | Command                                                                                      | Result                                                                                                                                    |
| -------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Spec     | `pnpm exec openspec validate f13-commercial-dashboard --strict`                              | `Change 'f13-commercial-dashboard' is valid`                                                                                              |
| Red      | `pnpm exec vitest run src/app/commercial-dashboard.test.tsx`                                 | `Tests 3 failed \| 20 passed (23)`: overdue 403, default handlers, future week; the loading test passed at once                           |
| Red      | `pnpm exec playwright test e2e/commercial-dashboard.spec.ts e2e/existing-screens-v2.spec.ts` | `3 failed \| 29 passed`: "Faturamento da semana" not found on the v2 dashboard at 390, 768, 1280 px; the Tab keyboard test passed at once |
| Green    | the same commands                                                                            | `Tests 23 passed (23)`; `32 passed`; whole unit suite `Tests 636 passed (636)`                                                            |
| Refactor | none needed                                                                                  | —                                                                                                                                         |
| Gates    | `pnpm format:check`                                                                          | `All matched files use Prettier code style!`                                                                                              |
| Gates    | `pnpm typecheck`; `pnpm lint`                                                                | exit 0; exit 0                                                                                                                            |
| Gates    | `spec:validate`; `skills:check`                                                              | `Totals: 14 passed, 0 failed`; exit 0                                                                                                     |
| Gates    | `pnpm exec vitest run --coverage --maxWorkers=2`                                             | `Tests 636 passed (636)`; statements 94.95 %, branches 92.48 %, functions 97.28 %, lines 95.97 %                                          |
| Gates    | `pnpm build`                                                                                 | exit 0                                                                                                                                    |
| Gates    | `pnpm test:e2e`                                                                              | `99 passed (1.7m)`                                                                                                                        |

The unit tests run with `--maxWorkers=2`: on this Windows machine the default
workers made unrelated tests hit their 5 s timeout on other branches.

### PM review fixes (2026-12-08)

The PM review merged `origin/main` (only conflict: the index in
`docs/changes/README.md`) and found, in Chromium, two keyboard defects the
tests missed: after "Semana anterior" the focus fell to the page, because the
week controls were inside the block replaced by the loading indicator; and a
date could not be typed, because the native field reports each keystroke of
the year (0001, 0020…) and the first one already asked for that week and
removed the field. The week controls now stay outside the loading and error
states, the field's draft follows the chosen week without remounting, and a
date is taken only with a four-digit year. Spec and design D2 updated first.

| Phase | Command                                                                                      | Result                                                                                                     |
| ----- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Spec  | `pnpm exec openspec validate f13-commercial-dashboard --strict`                              | `Change 'f13-commercial-dashboard' is valid`                                                               |
| Red   | `pnpm exec vitest run src/app/commercial-dashboard.test.tsx`                                 | `Tests 2 failed \| 23 passed (25)`: "Semana anterior" not found while loading; the complete date not shown |
| Red   | `pnpm exec playwright test e2e/commercial-dashboard.spec.ts -g keyboard`                     | `1 failed`: "Semana anterior" `Expected: focused` `Received: inactive`                                     |
| Green | `pnpm exec vitest run src/app/commercial-dashboard.test.tsx`                                 | `Tests 25 passed (25)`                                                                                     |
| Green | `pnpm exec playwright test e2e/commercial-dashboard.spec.ts e2e/existing-screens-v2.spec.ts` | `32 passed`                                                                                                |
| Gates | `pnpm format:check`; `pnpm typecheck`; `pnpm lint`; `spec:validate`; `skills:check`          | all exit 0; `Totals: 15 passed, 0 failed`                                                                  |
| Gates | `pnpm exec vitest run --coverage --maxWorkers=2`                                             | `Tests 656 passed (656)`; statements 94.39 %, branches 92.39 %, functions 96.74 %, lines 95.39 %           |
| Gates | `pnpm build`; `pnpm test:e2e`                                                                | exit 0; `105 passed (2.7m)`                                                                                |

A probe at 320, 360, and 390 px with a long customer name, a long seller name,
and an amount of R$ 123 million found no horizontal page scrolling.

Screenshots of the built portal with a simulated API and fictional data, in
`docs/changes/assets/f13-commercial-dashboard/`: the dashboard at 390, 768, and
1280 px, the previous week filtered by a seller, a week without revenue, and a
seller without access. They found one defect the tests did not: "Sem base para
%" in the KPI type wrapped onto two lines; it got a failing e2e test first.

Not tested: the page against the real backend (the routes are merged, but no
seeded database was used), Safari and Firefox, a screen reader.

## Related artifacts

- Task: `docs/tasks/commercial-dashboard/task.md`
- Proposal: `openspec/changes/f13-commercial-dashboard/proposal.md`
- Specification: `openspec/changes/f13-commercial-dashboard/specs/dashboard/spec.md`
- Design: `openspec/changes/f13-commercial-dashboard/design.md`
- Tasks: `openspec/changes/f13-commercial-dashboard/tasks.md`
- Backend: task #22, change `f13-dashboard-indicators`
- ADR: Not applicable. A read-only page in a new feature with the existing
  components, route guard, and API client; the shared `Input` only gains an
  optional field type. No boundary, data contract, dependency, or security
  invariant changes. Related: ADR 0004 (Midnight Radiance 2).

## Usage

The manager or finance opens "Painel" in the menu, or `/painel`. A week and a
seller can be linked directly: `/painel?semana=2026-11-30&vendedor=Carla`.

## Implementation notes

- The date field shows the browser's own date format (in a Portuguese browser,
  `dd/mm/aaaa`); the screenshots were taken in an English browser.
- "Today" for "Próxima semana" and the date limit comes from the browser clock
  in Recife time; the API still decides each week's contents.
- The seller filter lists the sellers who have overdue customers (design D5).
