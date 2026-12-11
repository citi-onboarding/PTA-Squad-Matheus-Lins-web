---
change_id: f15-monthly-revenue
date: 2026-12-10
status: in-progress
owners: [FlavioNorberto]
tags: [f15, us-015, rn-08, rn-13, rn-17, dashboard]
related_adrs: []
openspec_change: openspec/changes/f15-monthly-revenue/
---

# Monthly revenue evolution on the dashboard

## Objective

The manager saw one week of revenue on `/painel` (F13) but not how revenue
evolved since January 2025, nor who invoiced a month and which product
categories it came from (US-015, card #42). This change adds the section
"Evolução", built on the two routes of backend PR #36, which count each
receivable once (RN-17, backend ADR 0013).

## Change made

- The `dashboard` feature reads `GET /dashboard/monthly-revenue` and
  `GET /dashboard/monthly-revenue/:month`, validated with Zod, through two
  queries keyed by session (and month). The detail query stays idle until a
  month is chosen (`skipToken`).
- Month helpers (`lib/month-view.ts`) write a `YYYY-MM` month as `jan/2025`,
  `jan 2026`/`fev`, `Agosto de 2026`, and "agosto de 2026, R$ …" with fixed
  Portuguese names, never parsing it as a date. They also pick the month to
  show: the one in the address when the API listed it, otherwise the last month
  with revenue.
- Components: `monthly-evolution.tsx` (the section, its states, and the
  synchronization time), `revenue-bars.tsx` (one native button per month
  drawing its bar in SVG), `month-table.tsx` (the equivalent table behind "Ver
  como tabela"), `month-revenue.tsx` (the month detail), and
  `revenue-table.tsx`, now shared by the week's and the month's breakdowns.
- The bars stand side by side only when the chart's measured width gives each
  at least 28 px (`standingBars`, with the width measured before the first
  paint and then followed by a `ResizeObserver` in
  `hooks/use-element-width.ts`); otherwise each month is a full-width row with
  a horizontal bar. With 24 months the columns were 14 px wide at 390 px,
  16.5 px at 768 px, and 24.8 px at 1024 px, and a 25th month (January 2027)
  would bring 1024 px to 23.7 px, under the 24 px target size of WCAG 2.2 AA
  that axe checks; any fixed breakpoint fails again as the history grows
  (design D3, decided on 2026-12-10). The visible labels sit outside the
  buttons, so each bar's name is only its month in full and its amount (axe
  `label-content-name-mismatch`).
- The page treats a 403 from either new route as no access to the whole page,
  as it does for the weekly routes. The `/painel` route keeps `mes` in the
  address with `semana` and `vendedor`.
- The global stylesheet gains the `barup` and `grow` keyframes of `DESIGN.md`;
  both stop with the motion preference.
- Review fixes of 2026-12-10 (tasks §8):
  - Both schemas check `month` with `isMonth`, so an answer with a month that
    is not `YYYY-MM` is rejected at the feature boundary and the block shows
    its error (design D7).
  - The bars take their animation classes and stagger delay only when
    `useMotionPreference().motion` is on, instead of relying on the CSS alone.
  - Value reference lines (design D9): `valueTicks` picks a round step (1, 2,
    2.5, or 5 × 10ⁿ) for at most 5 lines beside standing bars or 3 above lying
    ones, and the bars are drawn against the last line; `shortReais` writes the
    compact amounts (`R$ 50 mil`, `R$ 1,5 mi`). The lines are `bg-white/10`
    behind the bars and, with the amounts, hidden from assistive technology.
    Standing bars keep a 4rem amount column, so `standingBars` gets the
    measured width minus 64 px.
  - The equivalent table shows one semester per page (`semesterOf`,
    `semestersOf`, `semesterTitle`), between "Semestre anterior" and "Próximo
    semestre" (design D5).
  - `revenue-bars.tsx` is split into `StandingBars`, `LyingBars`, and
    `BarButton`.

## Resulting behavior

- The manager and finance see "Evolução" between the week's revenue and
  "Clientes em atraso": one bar per month from jan/2025 to the current month,
  months without revenue at R$ 0,00, and "Atualizado em …" or "ERP ainda não
  sincronizado". The source of a month (spreadsheet or ERP) is not shown.
- Without a month in the address, the last month with revenue is chosen and
  marked in yellow; its detail shows "Agosto de 2026"-style heading, "Total do
  mês", and the tables by seller and by category, largest first, each adding up
  to the total, with "Sem categoria identificada" as the API names it.
- Choosing a bar or a month of the equivalent table shows that month and puts
  `mes=YYYY-MM` in the address, keeping the week and the seller; a reload keeps
  it. A month in the address that the API did not list is ignored.
- When no month has revenue, none is chosen; choosing one shows "Nenhum
  faturamento neste mês."
- "Ver como tabela" shows one semester at a time (at most 6 rows, `jan/2025`
  with its amount) under a heading like "2º semestre de 2026", between
  "Semestre anterior" and "Próximo semestre", each disabled at the end of the
  history. It opens on the chosen month's semester (the last one without a
  chosen month) and follows a month chosen on the chart while open; "Ocultar
  tabela" hides it. Neither the open state nor the page is in the address, and
  it starts hidden on every visit.
- The chart has round reference amounts: beside standing bars, up to five
  horizontal lines with their amounts on the left; above lying bars, up to
  three vertical lines with one row of amounts. With no revenue there are no
  lines.
- With the motion preference off ("Movimento" switch or the system
  reduced-motion setting), the bars appear at their size at once.
- Each bar is a Tab stop announcing "agosto de 2026, R$ 123.456,78" and is
  chosen with Enter or Space; the focus stays on it while the detail loads.
- A failure of the evolution or of the month shows the error and "Tentar de
  novo" in its block; the week keeps working. A seller, the administrator, or a
  403 sees "Você não tem acesso a esta página".
- Where each bar gets at least 28 px (for example 1280 px with 24 months) the
  bars stand side by side with `jan`, `fev`, … under them; otherwise (390,
  768, and 1024 px today) each month is a row with `jan/2025` on the left,
  about 750 px tall in total. Every bar is at least 24 × 24 px and there is no
  horizontal scrolling.

## Impact

- **API:** reads the two routes of backend PR #36, not yet merged on
  2026-12-10; this change must be merged after it. No other backend change.
- **Components:** the week's tables now render through the shared
  `revenue-table.tsx`; their output is unchanged (F13 tests green).
- **Tests of other screens:** the shared MSW handlers answer the monthly
  revenue with no month, and the v2 screens e2e answers both routes, so screens
  that open `/painel` keep running.
- **Styles:** two keyframes added to `globals.css`; no token change.
- **Dependencies and environment:** none.

## Validations executed

All on 2026-12-09 and 2026-12-10, Windows, Node 24.21.0; the gates were rerun on 2026-12-10 after the layout by measured width and again after the review fixes (tasks §8), which replace the earlier gate rows below.

| Phase    | Command                                                                                                                                                                      | Result                                                                                                                                                                                                                                                                                                               |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec     | `pnpm exec openspec validate f15-monthly-revenue --strict`                                                                                                                   | `Change 'f15-monthly-revenue' is valid` (also after the 2026-12-10 revision)                                                                                                                                                                                                                                         |
| Red      | `pnpm exec vitest run src/features/dashboard/__tests__/dashboard-month.test.ts src/app/monthly-revenue.test.tsx --reporter=verbose`                                          | `Tests 43 failed \| 10 passed (53)`: stubs (`expected '' to be 'jan/2025'`) and `Unable to find role="region" and name "Evolução"`; the 10 passing are the rejections, "no month", and the seller/admin rule of F13                                                                                                  |
| Red      | `pnpm exec playwright test e2e/commercial-dashboard.spec.ts`                                                                                                                 | `4 failed`, `5 passed`: `toHaveCount: Expected 24, Received 0`; the F13 tests still pass                                                                                                                                                                                                                             |
| Green    | the Red unit and integration files plus `src/app/commercial-dashboard.test.tsx`                                                                                              | `Tests 78 passed (78)` (after the sync-time test waited with `findByText`)                                                                                                                                                                                                                                           |
| Green    | `pnpm exec playwright test e2e/commercial-dashboard.spec.ts e2e/existing-screens-v2.spec.ts`                                                                                 | First `4 failed`: axe `label-content-name-mismatch`, then `target-size` and `target-offset` (`14px by 168px, should be at least 24px by 24px`) at 390 and 768 px; spec and design revised (horizontal bars below 1024 px)                                                                                            |
| Red      | `pnpm exec playwright test e2e/commercial-dashboard.spec.ts -g "F15 shows"`                                                                                                  | `2 failed`, `1 passed`: bar width `Received: 13.953125` (390 px) and `16.5` (768 px), expected `>= 24`                                                                                                                                                                                                               |
| Green    | `pnpm exec playwright test e2e/commercial-dashboard.spec.ts e2e/existing-screens-v2.spec.ts`; `pnpm exec vitest run`                                                         | `36 passed`; `Tests 756 passed (756)` (after `rounded-control` became `rounded-control-v2` for the v1-classes architecture test)                                                                                                                                                                                     |
| Refactor | `pnpm typecheck`; `pnpm exec vitest run src/features/dashboard src/app/monthly-revenue.test.tsx src/app/commercial-dashboard.test.tsx tests/architecture`; the two e2e files | exit 0; `Tests 84 passed (84)`; `36 passed`                                                                                                                                                                                                                                                                          |
| Spec     | `pnpm exec openspec validate f15-monthly-revenue --strict` (layout by measured width)                                                                                        | `Change 'f15-monthly-revenue' is valid`                                                                                                                                                                                                                                                                              |
| Red      | `pnpm exec vitest run src/features/dashboard/__tests__/dashboard-month.test.ts`; `pnpm exec playwright test e2e/commercial-dashboard.spec.ts -g "F15"`                       | `Tests 2 failed \| 24 passed (26)` (`expected true to be false` against the stub); `2 failed`, `4 passed`: 1024 px with 24 months standing (`Received: 24.828125`, expected lying), 1024 px with 25 months `Received: 23.671875`, expected `>= 24`                                                                   |
| Green    | `pnpm exec vitest run src/features/dashboard src/app/monthly-revenue.test.tsx src/app/commercial-dashboard.test.tsx tests/architecture`; the two e2e files                   | `Tests 87 passed (87)`; `38 passed`                                                                                                                                                                                                                                                                                  |
| Refactor | the same commands, after measuring before the first paint                                                                                                                    | `Tests 87 passed (87)`; `38 passed`                                                                                                                                                                                                                                                                                  |
| Spec     | `pnpm exec openspec validate f15-monthly-revenue --strict` (review fixes, lines, semesters)                                                                                  | `Change 'f15-monthly-revenue' is valid`                                                                                                                                                                                                                                                                              |
| Red      | `pnpm exec vitest run src/app/monthly-revenue.test.tsx src/features/dashboard`; `pnpm test:e2e -g "F15"`                                                                     | `Tests 19 failed \| 58 passed (77)` (`expected [] to deeply equal [ 1000000, …]`, `expected '' to be 'R$ 10 mil'`, animated bars with motion off); `4 failed`, `2 passed`: no `R$ 100 mil` / `R$ 50 mil` line                                                                                                        |
| Green    | the same commands; `pnpm exec vitest run`; `pnpm typecheck`; `pnpm lint`                                                                                                     | `Tests 77 passed (77)`; `6 passed`; `Tests 780 passed (780)`; exit 0                                                                                                                                                                                                                                                 |
| Red      | `pnpm exec vitest run src/app/monthly-revenue.test.tsx -t "bar height"` (defect found during Refactor)                                                                       | `1 failed \| 1 passed`: with motion on the bar lost `h-6`, because the Tailwind Prettier plugin trimmed the space in `"animate-grow " + "h-6 …"`                                                                                                                                                                     |
| Refactor | `pnpm exec vitest run src/app/monthly-revenue.test.tsx src/features/dashboard tests/architecture`; `pnpm test:e2e -g "F15"`; `pnpm typecheck`; `pnpm lint`                   | `Tests 86 passed (86)` (with the bar-height fix and `semestersOf`); `6 passed`; exit 0                                                                                                                                                                                                                               |
| Gates    | `pnpm format:check`                                                                                                                                                          | `All matched files use Prettier code style!`                                                                                                                                                                                                                                                                         |
| Gates    | `pnpm verify`                                                                                                                                                                | exit 0: `Tests 783 passed (783)`; `Totals: 17 passed, 0 failed (17 items)`; skills check ok                                                                                                                                                                                                                          |
| Gates    | `pnpm test:coverage`                                                                                                                                                         | exit 0 on the third run: `Tests 783 passed (783)`; `All files 94.73 \| 92.1 \| 96.39 \| 95.72`. The first two runs failed only on F01 tests timing out at 5 s under load (`6 failed`, then `1 failed`, in `admin.test.tsx` and `auth-flow.test.tsx`, not touched by this change; both files pass alone, `68 passed`) |
| Gates    | `pnpm build`                                                                                                                                                                 | exit 0: `✓ built in 2.87s`; the warning about a chunk above 500 kB was already on `main`                                                                                                                                                                                                                             |
| Gates    | `pnpm test:e2e`                                                                                                                                                              | exit 0: `117 passed`, `2 skipped` (the existing `admin-backend.spec.ts` skip)                                                                                                                                                                                                                                        |
| Merge    | `git merge origin/develop` (`ee6cfc8`: F22, F24, `dashboard-brazilian-date`)                                                                                                 | one conflict, the `docs/changes/README.md` index; all four rows kept                                                                                                                                                                                                                                                 |
| Gates    | `pnpm format:check` after the merge                                                                                                                                          | `All matched files use Prettier code style!`                                                                                                                                                                                                                                                                         |
| Gates    | `pnpm verify` after the merge                                                                                                                                                | exit 0: `Tests 818 passed (818)`; `Totals: 20 passed, 0 failed (20 items)`                                                                                                                                                                                                                                           |
| Gates    | `pnpm build` after the merge                                                                                                                                                 | exit 0: `✓ built in 14.28s`                                                                                                                                                                                                                                                                                          |
| Gates    | `pnpm test:e2e` after the merge                                                                                                                                              | exit 0: `123 passed`, `2 skipped`                                                                                                                                                                                                                                                                                    |
| Gates    | `pnpm test:coverage` after the merge                                                                                                                                         | exit 1 in four runs (`4`, `1`, `16`, and `3 failed` of 818), each time in other features (F01 `admin.test.tsx` and `auth-flow.test.tsx`, F05, F09), on `Test timed out in 5000ms` or a `findBy` wait under load; those four files pass alone (`Tests 168 passed (168)`)                                              |
| Gates    | `pnpm test:coverage --testTimeout=20000` after the merge                                                                                                                     | exit 0: `Tests 818 passed (818)`; `All files 94.72 \| 92.22 \| 96.4 \| 95.76`                                                                                                                                                                                                                                        |

Rerun on 2026-12-10, after a second merge of `origin/develop` (`642f38f`: F12 raw row, F18 triage screen, F24 finance document PDF; the only conflict was the `docs/changes/README.md` index), on Windows with Node 26.13.1:

| Phase  | Command                                                                    | Result                                                                                                                                                                                                                                                                               |
| ------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Gates  | `pnpm format:check`                                                        | `All matched files use Prettier code style!`                                                                                                                                                                                                                                         |
| Gates  | `pnpm verify`                                                              | exit 1 on Node 26: 511 tests in other features failed with `Cannot read properties of undefined (reading 'getItem')`, because Node 26 turns on its own `localStorage`, which hides the jsdom one; not a code failure                                                                 |
| Gates  | `NODE_OPTIONS=--no-experimental-webstorage pnpm verify`                    | exit 0: `Tests 1069 passed (1069)`; `Totals: 23 passed, 0 failed (23 items)`                                                                                                                                                                                                         |
| Gates  | `NODE_OPTIONS=--no-experimental-webstorage pnpm test:coverage`             | exit 0: `Tests 1069 passed (1069)`; `All files 95.39 \| 92.67 \| 96.85 \| 96.4`                                                                                                                                                                                                      |
| Gates  | `pnpm build`                                                               | exit 0                                                                                                                                                                                                                                                                               |
| Gates  | `pnpm test:e2e`                                                            | exit 0: `128 passed`, `2 skipped`                                                                                                                                                                                                                                                    |
| Manual | Chromium against the F15 API on a local copy of the history, keyboard only | 390 px: 24 lying bars from `janeiro de 2025` to `dezembro de 2026`, each focused with Tab (2 px focus ring) and chosen with Enter (`?mes=2025-03`); the month shows sellers and categories adding up to R$ 1.209.676,80; no horizontal scrolling at 390 or 1280 px; no console error |

After a third merge of `origin/develop` on 2026-12-10 (`8ee9da5`, F08 order cancellation; only the `docs/changes/README.md` index conflicted): `NODE_OPTIONS=--no-experimental-webstorage pnpm verify` exit 0, `Tests 1076 passed (1076)`, `Totals: 24 passed, 0 failed (24 items)`; `pnpm build` exit 0; `pnpm test:e2e` exit 0, `129 passed`, `2 skipped`.

The gates ran on Node 24.21.0, not the Node 22 of `AGENTS.md`; the CI of the pull request runs `format:check`, `verify`, and `build` on Node 22. `test:coverage` is not a CI step.

Not run: `pnpm test:datetime-timezones` (no date module changed; months are
handled as text and `lastSyncAt` uses the existing `parseAbsolute`), and the
Docker image (no Nginx or static delivery change). The Red checkpoint with the
PM (task 2.5) was not held before Green.

## Related artifacts

- Task: `docs/tasks/monthly-revenue/task.md`
- Proposal: `openspec/changes/f15-monthly-revenue/proposal.md`
- Specification: `openspec/changes/f15-monthly-revenue/specs/dashboard/spec.md`
- Design: `openspec/changes/f15-monthly-revenue/design.md`
- Tasks: `openspec/changes/f15-monthly-revenue/tasks.md`
- Backend: PR #36, change `f15-monthly-revenue`, ADR 0013 and ADR 0019
- ADR: Not applicable. The change adds a read-only section to the existing
  `dashboard` feature, consuming the backend contract as it is, with the
  existing components, query pattern, and access rule. The horizontal bars
  when the measured width cannot give each bar 28 px, the reference lines, the
  table by semester, and the address parameter `mes` are local to this screen
  and reversible; no system boundary, data contract, dependency, or security
  invariant changes, so no trigger of `docs/adr/README.md` is reached. The
  trade-offs are recorded in the change's `design.md` (D1 to D9).

## Usage

The manager or finance opens "Painel" (`/painel`). A month can be linked
directly, with or without a week and a seller:
`/painel?mes=2026-08&semana=2026-11-30&vendedor=Carla`.

## Implementation notes

- Months from 2026-10 show their whole revenue as "Sem categoria identificada"
  until ERP order items are synchronized (backend ADR 0019, separate task).
- The month range comes from the API, not from the browser clock: a month in
  the address is valid only if the API listed it.
- The layout depends on the chart's width, not on the viewport: as months are
  added, a screen that shows standing bars today will show lying bars once a
  bar would be narrower than 28 px.
- `revenue-bars.tsx` is 82 % covered by unit and integration tests: jsdom
  measures no width, so the standing layout is covered by the e2e at 1280 px.
- Write each Tailwind class list whole (`motion ? "animate-grow h-6 …" : "h-6
…"`): the Tailwind Prettier plugin trims a trailing space inside a string
  literal, which joined `animate-grow` and `h-6` into one unknown class.
