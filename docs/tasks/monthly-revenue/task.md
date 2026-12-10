---
title: Monthly revenue evolution on the dashboard
date: 2026-12-09
owners: [FlavioNorberto]
tags: [f15, us-015, rn-08, rn-13, rn-17, dashboard, sprint-3]
related_specs: []
related_adrs: [ADR-0003, ADR-0004]
---

# Monthly revenue evolution on the dashboard

Card #42 of the Sprint 3 release guide (F15, US-015, Should), due 2026-12-11.
Web part; the API is backend PR #36 (change `f15-monthly-revenue`).

## Objective

The manager sees one week of revenue on `/painel` (F13) but not how revenue
evolved since January 2025, nor who invoiced a month and which product
categories it came from. The backend now serves the monthly totals and the
detail of a month (backend PR #36). The dashboard must show the month-by-month
evolution, counting each receivable once (RN-17, backend ADR 0013), and, for a
chosen month, its revenue by seller and by category.

## Scope

### Included

- A section "Evolução" on `/painel`, for the manager and finance, with one bar
  per month from 01/2025 to the current month, drawn in the project's own SVG.
- Bars that stand side by side only when the measured chart width gives each
  at least 28 px; otherwise one full-width row per month with a horizontal bar
  (revised 2026-12-10, change design D3).
- Round value reference lines behind the bars, with their compact amounts
  (`R$ 50 mil`): at most 5 beside standing bars, 3 above lying ones (added
  2026-12-10, design D9).
- An equivalent table with the same months and amounts, opened by a button,
  one semester per page with "Semestre anterior" and "Próximo semestre"
  (revised 2026-12-10, design D5).
- Choosing a month, from a bar or from the table, by pointer or keyboard, shows
  two tables for that month: revenue by seller and revenue by category,
  largest first, each adding up to the month total.
- The chosen month is kept in the page address (`?mes=YYYY-MM`), like the
  chosen week.
- Without a month in the address, the last month with revenue is chosen.
- The time of the last ERP synchronization in the section (US-002).
- Loading, empty, and error states ("Tentar de novo") of the section and of the
  month detail, independent of the weekly blocks.
- Keyboard: each bar receives focus and announces its month and amount.
- 390 px without horizontal page scrolling; Midnight Radiance 2 components
  (`DESIGN.md`: `bar-muted`, selected bar, `barup`).

### Out of scope / Non-goals

- Any backend change; the two routes of PR #36 are consumed as they are.
- Choosing a custom range (`from`/`to`): the default range is always used.
- Showing the source of a month (spreadsheet or ERP).
- A new chart library.
- Synchronizing ERP order items; months from 2026-10 showing "Sem categoria
  identificada" is expected (backend ADR 0019).
- Changes to the weekly revenue or overdue customers blocks (F13, F14).
- The manager's mobile app.

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | `GET /dashboard/monthly-revenue` (no query = `2025-01` to the current Recife month) → `{ months: [{ month: "YYYY-MM", totalCents: int, source: "SPREADSHEET" \| "ERP" }], lastSyncAt: ISO instant \| null }`. `GET /dashboard/monthly-revenue/:month` → `{ month, totalCents, bySeller: [{ sellerCode, sellerName, totalCents }], byCategory: [{ category, totalCents }] }`. Amounts are integer cents shown as `R$ 1.234,56` (RN-13). `source` is validated but not shown; a `month` that is not `YYYY-MM` breaks the contract. |
| Uniqueness | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Listing    | Months ascending, including months with 0. Sellers and categories in API order (largest first); zero entries are omitted by the API.                                                                                                                                                                                                                                                                                                                                                                                             |
| Update     | Not applicable (read only).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Deletion   | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Errors     | 403 → "Você não tem acesso a esta página", as the rest of the dashboard (RN-08). Other failures → error message with "Tentar de novo" in the affected block only.                                                                                                                                                                                                                                                                                                                                                                |

## Acceptance criteria

- [ ] Given the history, when the manager opens the dashboard, then she sees
      one bar per month from 01/2025 to the current month.
- [ ] Given a month with no revenue, when the evolution is shown, then that
      month appears with R$ 0,00.
- [ ] Given no month in the address, when the dashboard opens, then the last
      month with revenue is chosen and its detail is shown.
- [ ] Given the evolution, when the manager chooses a month from a bar or from
      the table, then she sees that month's revenue by seller and by category,
      each table adds up to the month total, and the month is kept in the
      address.
- [ ] Given a chosen month in the address, when the manager reloads, then the
      same month is shown.
- [ ] Given a chosen month without revenue, when the detail is shown, then it
      says there was no revenue instead of empty tables.
- [ ] Given the evolution, when the manager presses "Ver como tabela", then
      the table shows the chosen month's semester with each month and its
      amount, and "Semestre anterior" and "Próximo semestre" move between
      semesters, disabled at the ends of the history.
- [ ] Given the evolution, when it is shown, then round reference amounts mark
      the bars' scale; with no revenue there are no lines.
- [ ] Given the motion preference off, when the evolution is shown, then the
      bars appear at their size at once.
- [ ] Given only the keyboard, when the manager tabs through the chart, then
      each bar receives focus, announces month and amount, and can be chosen.
- [ ] Given the evolution, when it is shown, then the time of the last ERP
      synchronization is shown, or that the ERP was never synchronized.
- [ ] Given an API failure on the evolution or on a month, when it loads, then
      the block shows the error and "Tentar de novo", and the weekly blocks keep
      working.
- [ ] Given a seller, or an API 403, when the dashboard opens, then she sees
      "Você não tem acesso a esta página".
- [ ] Given 390 px, when the manager uses the evolution, then there is no
      horizontal page scrolling and axe finds no violation.

## Technical constraints

- Midnight Radiance 2 (`DESIGN.md`, ADR 0003, ADR 0004); bars in own SVG, no
  new dependency; animation respects reduced motion.
- API data validated with Zod in `src/features/dashboard/types`; `api/*.ts`
  receives the injected `ApiClient`; query keys carry the session and the month.
- `lastSyncAt` parsed with `parseAbsolute`; `YYYY-MM` handled as a civil month,
  never as an instant.
- Vitest + Testing Library + MSW for the scenarios; Playwright + axe at 390,
  768, 1024, and 1280 px (user-visible change).
- Dependency direction app → features → shared.

## Context and references

- PRD: US-015, US-002, RN-08, RN-13, RN-17.
- Backend PR #36 (open on 2026-12-09), change `f15-monthly-revenue`, ADR 0013
  and ADR 0019 (Proposed).
- Web change `f13-commercial-dashboard` (spec `dashboard`, design D1 and D6).
- `DESIGN.md`: chart bars, `bar-muted`, selected bar, `barup` keyframe.

## Pending decisions

None. Settled by the task owner on 2026-12-09:

- The chosen month is kept in the address as `?mes=YYYY-MM`, like the week.
- Without a chosen month, the last month with revenue is shown.
- The equivalent table is opened by a button; a month can be chosen from it.
- The source of a month is not shown.
- A month in the address that is malformed, before `2025-01`, or after the
  current month is ignored, and the last month with revenue is shown, as a
  future week is ignored today.
- When no month has revenue, the bars show R$ 0,00, no month is chosen, and no
  detail is shown; any month can still be chosen.
- Whether the equivalent table is open is screen state only, not kept in the
  address.
- A 403 on the month detail denies the whole page, as on the weekly routes
  (F13 design D6).
- Months are shown abbreviated: `jan/2025` in the table and beside lying bars;
  `jan`, `fev`, … under standing bars, with the year only on January;
  `Agosto de 2026` as the detail heading; "agosto de 2026, R$ 123.456,78" when
  a bar receives focus. `YYYY-MM` is used only in the address and the API.

Revised on 2026-12-10 (change design D3, D5, D7, D9), after the 24 px target
size failed at 390 and 768 px and after the review of the first version:

- The bars stand only when each gets at least 28 px of the measured width;
  otherwise each month is a row with a horizontal bar.
- The table shows one semester per page, starting on the chosen month's
  semester and following a month chosen while it is open; the page is screen
  state only.
- Round reference lines with compact amounts mark the bars' scale.
- A month in an API answer that is not `YYYY-MM` is rejected at the feature
  boundary, and the block shows its error.
- The bars grow only when the motion preference allows it.
