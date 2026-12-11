## Why

The manager sees one week of revenue on `/painel` (F13) but not how revenue
evolved since January 2025, nor who invoiced a month and which product
categories it came from (US-015, card #42, Sprint 3, due 2026-12-11). The
backend now serves the monthly totals and the detail of a month (backend PR
#36, change `f15-monthly-revenue`), counting each receivable once (RN-17,
backend ADR 0013).

## What Changes

- A section "Evolução" on `/painel`, for the manager and finance only (RN-08):
  one bar per month from 01/2025 to the current month, months without revenue
  included, drawn in the portal's own SVG, with the time of the last ERP
  synchronization (US-002).
- An equivalent table with every month and its amount, opened by "Ver como
  tabela".
- Choosing a month, from a bar or from the table, shows that month's revenue by
  seller and by product category, largest first, each table adding up to the
  month total. The chosen month is kept in the page address (`?mes=YYYY-MM`);
  without one, the last month with revenue is shown.
- Keyboard: each bar receives focus, announces its month and amount, and can be
  chosen.
- Loading, empty, and error states per block ("Tentar de novo"); 390 px without
  horizontal page scrolling; Midnight Radiance 2 chart bars (`DESIGN.md`).
- Amounts in reais (RN-13); months shown as `jan/2025`, never as `YYYY-MM`.

Out of scope: any backend change; choosing a custom range (`from`/`to`);
showing the source of a month (spreadsheet or ERP); a chart library;
synchronizing ERP order items (months from 2026-10 showing "Sem categoria
identificada" is expected, backend ADR 0019); changes to the weekly revenue and
the overdue customers blocks (F13, F14); the manager's app.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dashboard`: adds the monthly revenue evolution and the detail of a month
  (US-015). The capability is introduced by `f13-commercial-dashboard`, merged
  but not yet archived, so `openspec/specs/dashboard/` does not exist yet; this
  change adds requirements only and must be archived after
  `f13-commercial-dashboard`.

## Impact

- **Business:** the manager reads the revenue trend and the composition of any
  month without spreadsheets; October 2026 is counted once.
- **Security:** read only. Access follows the existing `dashboard` page rule
  (MANAGER, FINANCE); the API enforces the same rule and its 403 shows the
  no-access message. No secret, no new `VITE_*` variable.
- **API contract:** consumes `GET /dashboard/monthly-revenue` and
  `GET /dashboard/monthly-revenue/:month` of backend PR #36 as they are,
  validated at runtime with Zod. This pull request must be merged after the
  backend one.
- **Code:** the `dashboard` feature (types, api, queries, lib, components), the
  `/painel` route component (`?mes=`), the shared MSW default handlers, and the
  `barup` keyframe in the global stylesheet.
- **Dependencies:** none.
