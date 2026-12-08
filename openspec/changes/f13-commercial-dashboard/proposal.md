## Why

The commercial manager still builds the weekly report by hand (US-013,
US-014). The backend already computes it (task #22, routes
`GET /dashboard/weekly-revenue` and `GET /dashboard/overdue-customers`), but
`/painel`, the home of the manager and finance, is an "under construction" page.
Task #23 is due on 2026-12-11 and is part of the homologation of the Must
stories.

## What Changes

- `/painel` shows the commercial dashboard instead of the under-construction
  page, for the manager and finance only (PRD 10.1); any other role sees "Você
  não tem acesso a esta página".
- **Revenue of the week** (US-013, RN-17): the total in reais (RN-13), the
  comparison with the previous week in R$ and in percent, the Monday-to-Sunday
  week shown, the time of the last ERP synchronization, and the choice of
  another week (previous, next up to the current week, or any date), kept in
  the page address.
- **Revenue by seller and by state:** two tables, largest revenue first.
- **Clientes em atraso** (US-014, RN-01): overdue amount, most days late, and
  seller, the most days late first, with a filter by seller; each customer
  opens the existing customer record with its overdue receivables.
- Loading, empty, and error states ("Tentar de novo", keeping the chosen week);
  390 px without horizontal page scrolling; keyboard use.
- Midnight Radiance 2 visual model (`DESIGN.md`): KPI tiles with one hero tile,
  glass cards, v2 tables that become labelled cards on a phone.

Out of scope: customers at risk (#26), month-by-month evolution (F15), charts,
any backend change, any change to the customer record, the manager's app (#27).

## Capabilities

### New Capabilities

- `dashboard`: the commercial dashboard of the portal: the week's revenue and
  its comparison, revenue by seller and by state, and the overdue customers,
  for the manager and finance.

### Modified Capabilities

None. The customer record (`customer-lookup`) is linked to, not changed.

## Impact

- **Business:** the weekly report needs no manual work; the manager sees which
  portfolios have overdue customers.
- **Security:** read only. Access follows the existing `dashboard` page rule
  (MANAGER, FINANCE); the API enforces the same rule and its 403 shows the
  no-access message. No secret or `VITE_*` variable.
- **API contract:** consumes the two routes of #22 as they are, validated at
  runtime with Zod; no backend change.
- **Code:** a new feature `src/features/dashboard/`, a route component in
  `src/app/routes/`, and `router.tsx` (the `/painel` route). Existing tests that
  expect the under-construction "Painel" heading are updated.
- **Dependencies:** none.
