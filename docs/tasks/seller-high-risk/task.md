---
title: High-risk customers on the seller's home screen (F28)
date: 2026-12-09
owners: [FlavioNorberto]
tags: [f28, us-028, churn-risk, rn-08]
related_specs: [openspec/changes/f28-seller-high-risk/specs/churn-risks/spec.md]
related_adrs: [ADR-0003]
---

# High-risk customers on the seller's home screen (F28)

## Objective

A seller only sees a customer's churn risk today by opening that customer's
record (F27). US-028 asks that, on signing in, the seller sees right away the
customers of their own portfolio at high risk and the main reason for each, so
they know whom to call first. This task adds a "Seus clientes em risco alto"
block at the top of `/clientes`, the seller's home screen, fed by the existing
`GET /churn-risks?band=HIGH` (backend #24).

## Scope

### Included

- A "Seus clientes em risco alto" block at the top of `/clientes`, above the
  customer search, for the seller only, shown whatever the search term is.
- Each customer with name and code, the "Alto" band badge (F27, DESIGN.md
  "Domain status mapping"), the main reason, and the calculation date
  ("Calculado em dd/mm/aaaa"). The customer opens the customer record
  (`/clientes/:code`).
- Highest risk first, in the order the API returns.
- At most 5 customers at first. With more, a "Ver todos (N)" button expands
  the list in the block itself, and "Mostrar menos" collapses it again.
- Empty state: "Nenhum cliente da sua carteira está em risco alto." when the
  portfolio has a calculation but no customer at high risk.
- No calculation: the block is not shown. Because the API answers both cases
  with an empty list, a calculation is recognised by asking for the `MEDIUM`
  and `LOW` bands only when the `HIGH` list is empty (decision 2026-12-09).
- Error: a discreet notice inside the block with "Tentar de novo"; the
  customer search keeps working (decision 2026-12-09).

### Out of scope / Non-goals

- A new API route, a new field in an existing response, or a migration.
- Manager and finance: they already have `/clientes-em-risco` (F27); the
  block is not shown to them and the listing is not requested for them.
- Opening `/clientes-em-risco` to the seller, or linking to it from the block
  (decision 2026-12-09: "Ver todos" expands in place).
- "Marcar contato" in the block (it stays in the customer record, F27).
- Medium and low risk customers in the block.
- The manager mobile app.

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | From each `GET /churn-risks` item (contract of F27, validated with the existing Zod schema): `customerCode`, `customerName`, `band`, `mainReason`, `calculatedAt`. The calculation date is shown in Recife time as `dd/mm/aaaa`. Other item fields are not shown.                                             |
| Uniqueness | Not applicable.                                                                                                                                                                                                                                                                                               |
| Listing    | `GET /churn-risks?band=HIGH`, keyed by the session (RN-08). The API returns only the seller's portfolio and orders by probability, highest first; the portal keeps that order. First 5 shown; "Ver todos (N)" shows all N. When empty, `?band=MEDIUM` and then `?band=LOW` tell whether a calculation exists. |
| Update     | Not applicable.                                                                                                                                                                                                                                                                                               |
| Deletion   | Not applicable.                                                                                                                                                                                                                                                                                               |
| Errors     | Any failed or invalid response of these listings (including 401, 403 for a seller without a seller code, 5xx, and a network error): the block shows "Não foi possível carregar os clientes em risco." with "Tentar de novo". The search on the same screen is unaffected.                                     |

## Acceptance criteria

- [ ] Given 3 customers of the seller's portfolio at high risk, when the seller opens `/clientes`, then the block lists the 3 with name, main reason, and calculation date, in the API's order.
- [ ] Given a high-risk customer of another portfolio, when the seller opens `/clientes`, then it does not appear (the API leaves it out; the portal shows only what the API returns).
- [ ] Given a customer in the block, when the seller chooses it, then the customer record `/clientes/:code` opens.
- [ ] Given 7 customers at high risk, when the seller opens `/clientes`, then the block shows the first 5 and "Ver todos (7)"; when the seller chooses it, then all 7 are shown and "Mostrar menos" collapses back to 5.
- [ ] Given a calculation but no customer at high risk, when the seller opens `/clientes`, then the block shows "Nenhum cliente da sua carteira está em risco alto.".
- [ ] Given no calculation for the portfolio (all three bands empty), when the seller opens `/clientes`, then the block is not shown.
- [ ] Given the manager or finance on `/clientes`, when the page opens, then the block is not shown and the churn risk listing is not requested.
- [ ] Given the churn risk listing fails, when the seller opens `/clientes`, then the block shows the error notice with "Tentar de novo" and the customer search still returns results.
- [ ] Given the error notice, when the seller chooses "Tentar de novo" and the API answers, then the block shows the customers.

## Technical constraints

- Reuse the F27 `churn-risks` feature: endpoint, Zod schema, query options
  keyed by session and filters, band badge, and date text.
- A feature does not import another: the block lives in `churn-risks`, and
  `src/app` composes it into the customer search page through a slot.
- Midnight Radiance 2 components (DESIGN.md, ADR 0003); works at 390 px
  without horizontal scrolling, keyboard reachable, AA contrast.
- Vitest, Testing Library, and MSW for HTTP; a Playwright + axe test, since
  the change is user-visible.
- No new dependency, no migration, no new route.

## Context and references

- PRD: US-028 (Should), RN-08.
- Backend `f27-churn-risks` (#24): `GET /churn-risks` contract,
  `docs/tasks/churn-risks.md` in the backend repository.
- Web F27 (#26): `openspec/changes/f27-churn-risks/`,
  `docs/tasks/churn-risks/task.md`, `src/features/churn-risks/`.
- `/clientes` route: `src/app/routes/customer-routes.tsx`.
- DocuData task #40 of the Sprint 3 release guide (deadline 2026-12-11).

## Pending decisions

None. The three gaps found while scoping were decided by the task owner on
2026-12-09:

- No calculation vs. no high risk: ask `MEDIUM` and `LOW` only when `HIGH` is
  empty (instead of dropping the rule or asking the backend for a new field).
- "Ver todos (N)": expand in the block (instead of opening
  `/clientes-em-risco` to the seller).
- API error: discreet notice with "Tentar de novo" (instead of hiding the
  block silently).
