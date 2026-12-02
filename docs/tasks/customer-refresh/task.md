---
title: Refresh the customer record from the ERP
date: 2026-12-02
owners: [thiagoac07]
tags: [F03, US-003, RN-01, RN-08, RN-15, customer-lookup, design-system]
related_specs:
  - openspec/changes/f03-customer-refresh/specs/customer-lookup/spec.md
  - openspec/changes/f04-customer-portal/specs/customer-lookup/spec.md
related_adrs: [ADR-0001, ADR-0002]
---

# Refresh the customer record from the ERP

## Objective

On the customer record, the seller confirms the available limit with ERP data at
that moment, before closing an order, without waiting for the hourly
synchronization, and always sees how old the data on screen is (F03, US-003,
Should). The API side is backend PR #14 (`POST /customers/:code/refresh` and the
`lastUpdatedAt` field).

## Scope

### Included

- An "Atualizar" button on the customer record that calls
  `POST /customers/:code/refresh` through the shared API client.
- The data time on the record: "Dados de [data] às [hora]" from `lastUpdatedAt`,
  and "Atualizado em [data] às [hora]" after a successful refresh.
- The record and its credit box show the refreshed data after a successful
  refresh.
- When the refresh fails, the message "Não foi possível atualizar agora.
  Mostrando dados de [data e hora]", with the data on screen kept.
- Layout checked at 390 px, 768 px, and 1280 px, using only design system
  components.

### Out of scope / Non-goals

- Refreshing the search results, products, or other customers.
- Automatic or periodic refresh on screen.
- Any change to the search page, the header sync status, or the order screens.
- New design system components (the existing Button and Alert cover the need).

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                   |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | The customer detail gains `lastUpdatedAt` (ISO 8601 date-time, required). The refresh answers the same customer detail. The 503 problem body carries `lastUpdatedAt`.                                                                                                                                                                        |
| Uniqueness | Not applicable.                                                                                                                                                                                                                                                                                                                              |
| Listing    | Not applicable.                                                                                                                                                                                                                                                                                                                              |
| Update     | A successful refresh replaces the record shown, including the credit box. Times are shown in America/Recife as `dd/mm/aaaa às hh:mm`.                                                                                                                                                                                                        |
| Deletion   | Not applicable.                                                                                                                                                                                                                                                                                                                              |
| Errors     | 503: "Não foi possível atualizar agora. Mostrando dados de [lastUpdatedAt of the problem]"; any other failure except 401, 403, and 404: the same message with the time of the data on screen; 403 and 404: the record is replaced by the existing access or not-found message; 401: the existing session rule returns to sign-in (ADR 0005). |

## Acceptance criteria

- [ ] Given an open customer record, when the seller clicks Atualizar, then the
      portal requests the refresh and shows the refreshed status, details, and
      credit.
- [ ] Given a completed refresh, when the seller looks at the record, then it
      shows "Atualizado em [data] às [hora]".
- [ ] Given an open record, when it loads, then it shows "Dados de [data] às
      [hora]".
- [ ] Given the ERP does not answer, when the seller clicks Atualizar, then the
      record stays on screen with "Não foi possível atualizar agora. Mostrando
      dados de [data e hora]".
- [ ] Given a refresh in progress, when the seller clicks again, then no second
      request is sent and the button keeps its name.
- [ ] Given the refresh answers 403 or 404, when it finishes, then the record is
      replaced by the access or not-found message.
- [ ] Given widths of 390 px, 768 px, and 1280 px, when the record is opened,
      then the layout fits without horizontal scroll, text is not cut, touch
      targets are at least 44 px, and only design system components are used.

## Technical constraints

- Calls through `src/shared/lib/api` with `getAuthHeaders` and `onUnauthorized`
  from sign-in (Sprint 1); no new HTTP client.
- Runtime validation of the API data with Zod.
- Query keys include the session key, as the customer record already does
  (RN-08).
- Design system only: tokens, Button, Alert, and patterns from `DESIGN.md` and
  ADR 0001; a missing component would be added to the design system and
  documented in `DESIGN.md` in the same PR.
- Mobile first; checked at 390 px, 768 px, and 1280 px.
- No new dependency.

## Context and references

- PRD: US-003, RN-01, RN-08, RN-15.
- Customer record: change `f04-customer-portal` (capability `customer-lookup`).
- Backend: PR #14, change `f03-customer-refresh`.
- Design system: `DESIGN.md`, ADR 0001, ADR 0002.

## Pending decisions

None. Resolved by the task owner on 2026-12-02 (backend task): the record always
shows the data time (`lastUpdatedAt` on the detail), and the time is the latest
confirmation with the ERP.
