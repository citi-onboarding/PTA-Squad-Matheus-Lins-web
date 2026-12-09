---
title: Commercial dashboard screen
date: 2026-12-07
owners: [thiagoac07]
tags: [f13, f14, us-013, us-014, rn-13, rn-17, dashboard, sprint-3]
related_specs: []
related_adrs: [ADR-0003, ADR-0004]
---

# Commercial dashboard screen

Task #23 of the Sprint 3 release guide (F13 and F14, US-013 and US-014),
due 2026-12-11.

## Objective

The commercial manager builds the weekly report by hand. The backend already
computes it (task #22: `GET /dashboard/weekly-revenue` and
`GET /dashboard/overdue-customers`), but `/painel` is still an "under
construction" page. The manager and finance must open the dashboard and find
the week's report ready: revenue by seller and by state, the comparison with
the previous week, and the customers with overdue receivables, without
assembling anything by hand.

## Scope

### Included

- The route `/painel`, already in the menu of the manager and finance, replaces
  the under-construction page.
- Revenue of the week: the total, the comparison with the previous week in
  reais and in percent, the week shown (Monday to Sunday), the choice of
  another week, and the time of the last ERP synchronization.
- Tables of the week's revenue by seller and by state.
- A "Clientes em atraso" block with a filter by seller; opening a customer goes
  to the existing customer record (`/clientes/:code`), which already lists the
  overdue receivables.
- Loading, empty, and error states; 390 px without horizontal page scrolling;
  full keyboard use.
- The Midnight Radiance 2 visual model (`DESIGN.md`, ADR 0004): glass cards,
  KPI tiles with one hero tile, v2 tables that become cards on a phone.

### Out of scope / Non-goals

- Customers at risk on the dashboard (#26).
- Month-by-month revenue evolution (F15, US-015).
- Charts beyond what is needed to read the numbers.
- Any backend change: the two routes of #22 are used as they are.
- Changes to the customer record or its overdue receivables block.
- The manager's mobile app (#27).

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | `GET /dashboard/weekly-revenue?week=YYYY-MM-DD` (any day of the week; omitted = current week): `weekStart`, `weekEnd`, `totalCents`, `previousTotalCents`, `variationCents`, `variationPercent` (null when the previous week had no revenue), `bySeller[]` (`sellerCode`, `sellerName`, `totalCents`), `byState[]` (`state`, `totalCents`), `lastSyncAt` (null when never synchronized). `GET /dashboard/overdue-customers?sellerCode=`: `code`, `legalName`, `sellerCode`, `sellerName`, `overdueCents`, `maxDaysLate`, `overdueCount`. Amounts are integer cents shown as `R$ 1.234,56` (RN-13). |
| Uniqueness | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Listing    | Sellers and states from the largest revenue to the smallest; overdue customers from the most days late to the fewest; the overdue list filtered by one seller or all.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Update     | Not applicable (read only).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Deletion   | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Errors     | A seller (or the administrator) opening `/painel` sees "Você não tem acesso a esta página"; an API 403 shows the same. An API failure shows the design-system error message with "Tentar de novo" and keeps the chosen week.                                                                                                                                                                                                                                                                                                                                                                       |

## Acceptance criteria

- [ ] Given the manager, when she opens the dashboard, then she sees the
      current week's revenue, the comparison with the previous week in R$ and
      in %, and the time of the last update.
- [ ] Given the dashboard, when the manager chooses another week, then every
      number (total, comparison, sellers, states) is that week's.
- [ ] Given the dashboard, when the manager reads the detail, then she sees the
      week's revenue by seller and by state, largest first.
- [ ] Given a previous week without revenue, when the dashboard shows the
      comparison, then it shows the difference in R$ and no percentage.
- [ ] Given the overdue list, when the manager filters by a seller and opens a
      customer, then she sees the customer record with the overdue
      receivables.
- [ ] Given the overdue list, when it is shown, then each customer has the
      overdue amount, the most days late, and the seller, the most days late
      first.
- [ ] Given a week without revenue or no overdue customer, when the dashboard
      is shown, then it says so instead of an empty table.
- [ ] Given a seller, when she opens `/painel`, then she sees "Você não tem
      acesso a esta página".
- [ ] Given an API failure, when the dashboard loads, then it shows the error
      message and "Tentar de novo", and the chosen week is kept.
- [ ] Given 390 px, when the manager uses the dashboard, then there is no
      horizontal page scrolling, and everything works by keyboard.

## Technical constraints

- Design system of #1 in its Midnight Radiance 2 version (`DESIGN.md`,
  ADR 0003 and ADR 0004); amounts in reais (RN-13).
- Tests with simulated API answers in the format of #22 (MSW in Vitest, routed
  answers in Playwright), plus axe at 390, 768, and 1280 px.
- API data validated at runtime with Zod; query keys include the session and
  every input that changes the answer (week, seller).
- Dates of the API parsed with the shared helpers (`parseWallClock`,
  `parseAbsolute`) and shown in Recife time.
- Dependency direction app → features → shared; no new dependency.

## Context and references

- PRD: US-013, US-014, RN-13, RN-17; section 10.1 (Painel do comercial: manager
  and finance).
- Backend task #22, change `f13-dashboard-indicators` (merged): the two routes and their
  OpenAPI contract.
- Existing pieces: the `dashboard` protected page and `/painel` home of the
  manager and finance (`role-access.ts`), the menu item "Painel", the customer
  record `/clientes/:code` with "Títulos vencidos" (F04), `sync-status`.
- Prototype: the dashboard screen of the team prototype (a wireframe; the
  visual model is `DESIGN.md`).

## Pending decisions

None. The PRD question about regions (§12.4) is settled by the task: by state.
What "revenue" means is settled by RN-17 and the backend of #22 (receivables
issued in the week).
