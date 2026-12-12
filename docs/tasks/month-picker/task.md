---
title: Choose the month of the revenue evolution in a calendar
date: 2026-12-11
owners: [FlavioNorberto]
tags: [f15, us-015, rn-13, dashboard, sprint-3]
related_specs: [openspec/changes/f15-monthly-revenue/specs/dashboard/spec.md]
related_adrs: [ADR-0003]
---

# Choose the month of the revenue evolution in a calendar

Card #45 of the Sprint 3 release guide (F15, US-015, Should, 1 point). Asked
by the manager in the assisted session of 2026-12-11 (31:42 to 33:15 and
47:33 to 47:57 of the transcript). Builds on change `f15-monthly-revenue`
(web PR #27, merged).

## Objective

To reach an old month of the revenue evolution, the manager has to press
"Semestre anterior" several times. She asked for a calendar, or another easier
way, to pick the month and year directly and see that month's revenue.

## Scope

### Included

- A "Ver como calendário" control in the section "Evolução" of `/painel`, next
  to "Ver como tabela", that opens a calendar of months below them across the
  section's width ("Ocultar calendário" closes it). The calendar and the table
  are never open together.
- The calendar shows one year at a time: a grid of its 12 months (four columns
  and three rows from 768 px, two columns below), each on the dashboard's glass
  gradient with its capitalized name ("Janeiro"), its revenue in reais, and a
  tag comparing it with the year's average monthly revenue (green above, red
  below, grey within), and "Ano anterior" and "Próximo ano".
- The years go from the first to the last month the API lists (today
  2025-01 to the current month). Months of those years that the API does not
  list are shown unavailable and cannot be picked; a listed month with R$ 0,00
  can be picked.
- Picking a month does the same as choosing its bar: it becomes the chosen
  month (`?mes=`), and its revenue by seller and by category is shown. The
  calendar stays open on the picked month.
- Keyboard: the arrow keys move between the months of the shown year and stop
  at its edges; Enter picks; Escape closes; the focus is always visible.
- 390 px without horizontal page scrolling; Midnight Radiance 2 components and
  tokens.

### Out of scope / Non-goals

- Any change to the API or to the F15 rules (default month, address, detail).
- Choosing a date range or a day.
- A calendar or date-picker library.
- Keeping the calendar's open state or shown year in the address.
- Removing or changing "Semestre anterior" and "Próximo semestre".
- Arrow keys crossing into the previous or next year.
- The manager's mobile app.

## Rules and contract

| Item       | Definition                                                                                                                                                                                     |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | The same `GET /dashboard/monthly-revenue` answer already loaded by the section; no new call. Amounts are integer cents shown as `R$ 1.234,56` (RN-13). Months are shown with Portuguese names. |
| Uniqueness | Not applicable.                                                                                                                                                                                |
| Listing    | Months of the shown year from January to December. The years are those of the listed months, ascending.                                                                                        |
| Update     | Picking a month changes the chosen month already kept as `?mes=YYYY-MM` (F15); there is no second chosen-month state.                                                                          |
| Deletion   | Not applicable.                                                                                                                                                                                |
| Errors     | The calendar is shown only when the evolution has loaded; loading and failure stay as in F15.                                                                                                  |

## Acceptance criteria

- [ ] Given the dashboard, when the manager opens the calendar and picks March
      2025, then March 2025 is chosen and its revenue by seller and by category
      is shown, without pressing "Semestre anterior".
- [ ] Given the table open, when the manager opens the calendar, then the
      table is hidden, and the other way round.
- [ ] Given the calendar, then each month shows its capitalized name, its
      revenue, and a green, red, or grey tag for above, below, or within the
      year's average, and the chosen month is marked.
- [ ] Given a month before the first or after the last listed month, then it is
      unavailable and cannot be picked; "Ano anterior" and "Próximo ano" are
      unavailable at the first and the last year.
- [ ] Given only the keyboard, when the manager opens the calendar, then she
      reaches any month of the year with the arrow keys, changes year with the
      year controls, picks with Enter, and the focus is always visible; Escape
      closes the calendar.
- [ ] Given a month picked, then the calendar stays open with the month marked
      and focused.
- [ ] Given 390 px, then the calendar fits without horizontal page scrolling
      and axe finds no violation.

## Technical constraints

- Midnight Radiance 2 (`DESIGN.md`, ADR 0003); `DESIGN.md` has no calendar
  component, so the grid is built from v2 buttons and tokens; no new
  dependency.
- The chosen month comes from `chosenMonth` and the address, as today.
- Vitest + Testing Library + MSW with the current API format; Playwright + axe
  at 390, 768, 1024, and 1280 px (user-visible change).
- Dependency direction app → features → shared.

## Context and references

- PRD: US-015, RN-13; section 10.1 (commercial dashboard).
- Change `f15-monthly-revenue` (spec `dashboard`: choosing a month, equivalent
  table, keyboard, phone) and its design D1, D5.
- Code: `src/features/dashboard/components/monthly-evolution.tsx`,
  `month-table.tsx`, and `lib/month-view.ts`.
- Depends on card #42 (F15 evolution, web PR #27, merged).

## Pending decisions

None. Settled by the task owner on 2026-12-11:

- Own grid of 12 months, not `<input type="month">`.
- A panel below its control, closed when a month is picked.
- Each month shows its name and its revenue.
- The years follow the months the API lists; months outside them are
  unavailable.
- The arrow keys stop at the edges of the shown year.
- The control reads "Ver como calendário" / "Ocultar calendário".
- Picking the already chosen month moves a hand-paged table back to its
  semester (dropped on the revision below).

Revised by the task owner on 2026-12-11, after trying the first version:

- The calendar spans the section's width: four columns and three rows from
  768 px, two columns below.
- Month names are capitalized ("Janeiro"); each month has the glass gradient of
  the KPI tiles.
- Each month has a tag: "Faturamento acima/abaixo/dentro do faturamento médio
  anual", green, red, or grey (later naming the year, below). The average is the mean of every month the API
  lists in that year, the current month included.
- The table and the calendar are never open together.
- Picking a month keeps the calendar open; Escape still closes it.
- Later the same day: the tags name the shown year ("Faturamento abaixo do
  faturamento médio de 2025") in a smaller, regular-weight type, and below the
  months the calendar says "O faturamento médio do ano de 2025 é de R$ …",
  rounded to the cent.
- Later still: the tag reads "Abaixo do faturamento médio de 2025" (also
  "Acima", "Dentro") in 10 px, one line where it fits and wrapping only where
  it does not. Below the revenue, each month shows its change from the same
  month of the previous year ("+12,4% vs. jan/2025"); the current month is
  compared with the whole previous-year month and marked "(parcial)"; without
  that month it says "Sem dados de 2024", and with R$ 0,00 in it "Sem
  faturamento em mar/2025".
- The calendar moves to the year of a month chosen on a bar (first answered
  the other way, then reversed by the task owner the same day).
- This replaces the card's criterion that an open table moves to the picked
  month's semester; the PM is to be told. Months before 2025-01 (for example
  December 2024) appear only if the API lists them, which needs a backend
  change and stays out of scope.
