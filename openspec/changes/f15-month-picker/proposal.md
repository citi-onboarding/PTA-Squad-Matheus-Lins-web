## Why

To reach an old month of the revenue evolution on `/painel`, the manager has to
press "Semestre anterior" several times. In the assisted session of 2026-12-11
she asked for a calendar to pick the month and year directly (US-015, card #45,
Sprint 3). Task: `docs/tasks/month-picker/task.md`.

## What Changes

- A "Ver como calendário" control in the section "Evolução", next to "Ver como
  tabela", opens a calendar of months across the section's width: one year at
  a time, its 12 months (four columns from 768 px, two below) with their
  capitalized name, revenue in reais (RN-13), and a tag saying whether the
  month is above, below, or within the year's average monthly revenue, the
  average itself below the months, and "Ano anterior" and "Próximo ano". The calendar and the table are never open
  together.
- Only the months the API lists can be picked; the other months of those years
  are shown unavailable, and the years stop at the first and the last listed
  month.
- Picking a month chooses it exactly as its bar does (detail by seller and by
  category, `?mes=` in the address); the calendar stays open on the picked
  month.
- Keyboard: arrow keys between the months of the year, Enter to pick, Escape
  to close with the focus back on the control.
- Revised on 2026-12-11 after the task owner tried the first version (closed
  on pick, three narrow columns, both panels open, no tag). This replaces the
  card's criterion "the open table moves to the picked month's semester",
  which no longer applies with one panel at a time; the PM is to be told.

Out of scope: any API change or change to the F15 rules; a date range or a day;
a calendar library; keeping the calendar state in the address; removing the
semester buttons of the table; showing months before 2025-01 (the API's default
range); the manager's app.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dashboard`: adds choosing a month from a calendar of months to the revenue
  evolution (US-015). The evolution's requirements live in the unarchived
  change `f15-monthly-revenue`, so this change adds requirements only and must
  be archived after it.

## Impact

- **Business:** the manager reaches any month of the history in a few
  keystrokes or taps, as asked in the assisted session.
- **Security:** none. Read only; no new route, no secret, no new `VITE_*`
  variable; access stays the `dashboard` page rule (RN-08).
- **API contract:** none. The calendar reads the `GET /dashboard/monthly-revenue`
  answer the section already loads; no new request.
- **Code:** the `dashboard` feature (`lib/month-view.ts`, the evolution
  section, the equivalent table, and a new calendar component).
- **Dependencies:** none.
