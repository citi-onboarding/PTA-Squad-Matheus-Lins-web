---
title: Contract notices banner and page (F22)
date: 2026-12-09
owners: [thiagoac07]
tags: [F22, US-022, RN-08, RN-11, contracts, sprint-3]
related_specs:
  - openspec/changes/f22-contract-notices/specs/contracts/spec.md
  - openspec/changes/f21-contracts/specs/contracts/spec.md
related_adrs: [ADR-0001, ADR-0002]
---

# Contract notices banner and page (F22)

Task #39 of the Sprint 3 release guide (F22, US-022, Should), due 2026-12-11.
Paired with the backend change `f22-contract-notices`, which adds
`GET /contract-notices` and `POST /contract-notices/:contractId/handled`.

## Objective

The manager sees, as soon as she enters the portal, how many contracts need a
renewal notice. She opens the queue and marks each notice as handled, so the
portal records who handled it and when (US-022, RN-11).

## Scope

### Included

- A banner "X contratos precisam de aviso" at the top of every internal page,
  for the manager only. It links to the notices page and is absent when the
  queue is empty.
- The page `/contratos/avisos`:
  - customer, number, notice deadline and state for each notice, by the
    closest deadline;
  - "Marcar como tratado" with an optional note of up to 500 characters;
  - the confirmation with the manager's name and the date.
- Loading, empty, error and access-denied states, at 390 px and with the
  keyboard, with the Midnight Radiance 2 components (#31).

### Out of scope / Non-goals

- The app (#43).
- Expired contracts in the queue.
- E-mail or push.
- A history of handled notices.
- API changes beyond the paired backend change.
- Changes to the `/contratos` list (#21).

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | `GET /contract-notices` → `{ items: [{ contractId, number, customerCode, customerName, endDate, noticeDeadline, status: NOTICE_DUE \| NOTICE_OVERDUE }] }`. `POST /contract-notices/:contractId/handled` with `{ note? }` → 201 `{ handledBy: { id, name }, handledAt }`.                                                                                                         |
| Uniqueness | Not applicable in the portal: the API refuses a second handling with 409.                                                                                                                                                                                                                                                                                                         |
| Listing    | The order the API returns: closest notice deadline first. State text: `NOTICE_DUE` "Avisar até dd/mm/aaaa", `NOTICE_OVERDUE` "Prazo de aviso vencido" (the #21 labels and tones).                                                                                                                                                                                                 |
| Update     | Marking a notice removes it from the queue and the banner count after the API answers 201.                                                                                                                                                                                                                                                                                        |
| Deletion   | Not applicable.                                                                                                                                                                                                                                                                                                                                                                   |
| Errors     | 401 → the session ends; 403 → "Você não tem acesso a esta página"; 409 → a message that the notice was already handled or left the queue, and the queue is reloaded; other errors → a retry message. A note over 500 characters is blocked before sending, so the API's 400 for a long note is not reachable from the portal and has no own message (owner decision, 2026-12-09). |

## Acceptance criteria

- [ ] Given a contract whose notice deadline is in 20 days, when the manager
      enters the portal, then she sees the banner "1 contrato precisa de aviso"
      and, on the notices page, the contract as "Avisar até [data]".
- [ ] Given a notice, when the manager marks it as handled, then it leaves the
      queue and the page confirms with her name and the date; marking it again
      is refused (409) with a message.
- [ ] Given only contracts on time or expired, when the manager enters the
      portal, then there is no banner and the page says there are no notices.
- [ ] Given a seller, when they open `/contratos/avisos`, then the page denies
      access and no banner appears.
- [ ] Given 390 px and keyboard only, when the manager uses the banner and the
      queue, then everything works without horizontal scrolling.

## Technical constraints

- Reuse the #21 contract labels, tones and date formatting.
- TanStack Query and Zod for the API, MSW handlers for tests, Playwright with
  axe for the browser check.
- Midnight Radiance 2 components (#31); no new dependency.

## Context and references

- PRD: US-022, RN-11, section 10.1.
- #21 web change `f21-contracts` (the `/contratos` page, labels and tones).
- Backend change `f22-contract-notices`.

## Pending decisions

None. The task lists none. The owner decided on 2026-12-09 that `handledBy`
is `{ id, name }` and that handled notices have no history screen.
