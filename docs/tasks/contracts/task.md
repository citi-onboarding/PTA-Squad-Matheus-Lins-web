---
title: Contracts screen with the notice state (F21)
date: 2026-12-04
owners: [thiagoac07]
tags: [F21, US-021, RN-08, RN-11, contracts]
related_specs:
  - openspec/changes/f21-contracts/specs/contracts/spec.md
related_adrs: [ADR-0001, ADR-0002]
---

# Contracts screen with the notice state (F21)

## Objective

Supply contracts passed their notice deadline unnoticed because they sit as
PDFs in a folder (PRD 4.1). The manager opens Contratos and sees every stored
contract with the state of its notice period, closest deadline first, so she
decides in time whether to renew (US-021, EP-09). The backend stores the
contracts and calculates the deadline and the state (backend change
`f21-contracts`); this task builds the screen on top of it.

## Scope

### Included

- The `/contratos` page, replacing its "under construction" placeholder. Only
  the manager opens it; the route and the menu item already exist.
- One row per contract: customer (name and code), number, end date, notice
  deadline, and state, sorted by the closest notice deadline as the API answers.
- The state stands out as a status badge with its text: "Em dia", "Avisar até
  dd/mm/aaaa", "Prazo de aviso vencido", or "Vencido".
- Filters by state and by customer.
- A semantic table on wide screens and labelled cards at 390 px.
- Loading, empty, error (with "Tentar de novo"), and access-denied states.

### Out of scope / Non-goals

- Contract notices and "mark as handled" (F22, US-022).
- A form to create a contract: the triage review screen (card #20) will save
  them. Editing and deleting are not part of the product.
- Reading the PDF and the triage screens (cards #19 and #20).
- A contract detail page.
- Any backend change in this repository.

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | From `GET /contracts`: `id`, `number`, `customerCode`, `customerName`, `startDate`, `endDate`, `noticeDays`, `noticeDeadline`, `status`, `autoRenewal`, `paymentTermDays`, `minimumMonthlyVolumeCents`, `hasAmendment`, `documentId`, `createdBy`, `createdAt`. The screen shows customer, number, end date, notice deadline, and state. Calendar dates (`YYYY-MM-DD`) are shown as `dd/mm/aaaa` without any timezone conversion. |
| State      | `ON_TIME` → "Em dia"; `NOTICE_DUE` → "Avisar até [noticeDeadline]"; `NOTICE_OVERDUE` → "Prazo de aviso vencido"; `EXPIRED` → "Vencido". The API calculates the state (RN-11, 30 days for every customer); the screen never recalculates it.                                                                                                                                                                                       |
| Uniqueness | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Listing    | The order the API answers: closest notice deadline first. State filter: all, or one of the four states. Customer filter: all, or one customer among those with a stored contract.                                                                                                                                                                                                                                                 |
| Update     | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Deletion   | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Errors     | 401 returns to sign-in (existing session handling). 403 shows "Você não tem acesso a esta página". A network or server error shows a message and "Tentar de novo". No contract shows "Nenhum contrato salvo"; no contract for the filters shows "Nenhum contrato com esses filtros".                                                                                                                                              |

## Acceptance criteria

- [x] Given the manager and stored contracts, when she opens Contratos, then she sees customer, number, end date, notice deadline, and state of each contract, closest deadline first.
- [x] Given today 2026-12-03 and a contract with notice deadline 2026-12-20, when the manager opens Contratos, then its state reads "Avisar até 20/12/2026".
- [x] Given the 6 sample contracts stored, when the manager opens Contratos, then each shows the state of the backend answer key.
- [x] Given a state or customer filter, when the manager picks it, then only matching contracts show.
- [x] Given a seller, when they open /contratos, then they see "Você não tem acesso a esta página" and no contract request is made.
- [x] Given no stored contract, when the manager opens Contratos, then she sees "Nenhum contrato salvo".
- [x] Given the API fails, when the manager opens Contratos, then she sees an error message and "Tentar de novo", which repeats the request.
- [x] Given a 390 px screen, when the manager opens Contratos, then each contract is a labelled card with the same fields.

## Technical constraints

- Only the portal API. Calls go through `src/shared/lib/api` with the session
  headers; a 401 returns to sign-in (backend ADR 0005).
- API data is validated with Zod at the feature boundary. Query keys include
  the session key and every filter (RN-08).
- Design system only: the components, tokens, and patterns of `DESIGN.md` on
  `main` (Midnight Radiance alpha) and ADR 0001. A missing component is added to
  the design system and documented in `DESIGN.md` in the same PR.
- Mobile first, checked at 390 px, 768 px, and 1280 px, and by keyboard only.
- A feature does not import another feature. No new dependency.
- Component tests for the list, the filters, and every state; an e2e test with
  fictional data.

## Context and references

- PRD: US-021, US-001 (access-denied text), RN-08, RN-11, sections 4.2 and 10.1.
- Backend: change `f21-contracts` (`GET /contracts`).
- `src/features/auth/components/require-role.tsx`,
  `src/features/auth/lib/role-access.ts` (contracts: MANAGER only),
  `src/app/router.tsx` (current placeholder).
- Unblocks card #20 (triage review) and F22 (contract notices).

## Pending decisions

None. The 30-day notice period for every customer was decided at the client
meeting of 2026-12-02; the backend owns the state calculation.
