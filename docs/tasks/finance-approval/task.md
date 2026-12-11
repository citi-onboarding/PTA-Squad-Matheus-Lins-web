---
title: Finance screens - forward a credit-blocked order, finance queue, and decision on the order
date: 2026-12-11
owners: [FlavioNorberto]
tags: [f08, us-008, rn-03, rn-12, rn-13, orders, finance, sprint-3]
related_specs:
  [openspec/changes/f08-finance-approval/specs/finance-approval/spec.md]
related_adrs: [ADR-0003]
---

# Finance screens - forward, queue, and decision (F08, US-008)

## Objective

Bring the backend #34 flow to the portal: a seller forwards a credit-blocked
order to finance with a justification; finance opens a queue with what it needs
to decide and approves (sending the order to the ERP) or refuses with a reason;
the seller sees the decision on the order. Today a `CREDIT_BLOCKED` order has no
way out in the portal.

## Scope

### Included

- Order detail of a `CREDIT_BLOCKED` order: "Encaminhar ao financeiro" for the
  order's seller and the manager, with a required justification (1-500
  characters after trimming).
- Order builder over-limit block: the same "Encaminhar ao financeiro" (PM
  decision 2026-12-11). It recalculates the limit without a send; when the
  limit now covers the order, nothing is sent ("O limite atualizado cobre este
  pedido. Você já pode enviar ao ERP." and "Enviar" enabled); otherwise it
  sends the order (the API credit-blocks it) and forwards it.
- Finance-only route `/financeiro/fila` with a menu entry: customer, seller,
  total, available limit, excess, and justification, oldest forward first;
  "Aprovar" and "Recusar" (required reason, 1-500 characters).
- Approve shows the send outcome (ERP number or Portuguese message); a price
  change opens the F07 price dialog for finance to confirm.
- Status labels "Aguardando financeiro", "Aprovado", "Recusado" in the detail,
  history, and listings; justification and refusal reason in the detail; the
  three statuses in the Meus pedidos filter.
- Loading, empty ("Nenhum pedido aguardando"), and error states; 390 px and
  keyboard only.

### Out of scope / Non-goals

- Any API change (#34).
- App notice (F17), e-mail, or push.
- A finance retry of a failed approved send (the seller or manager retries).
- Enabling "Enviar" above the limit in the order builder.
- Queue pagination or search; expiry; approval limits.
- Order cancellation (`order-cancellation`).

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | Forward `{ justification }`, refusal `{ reason }`: required string, 1-500 characters after trimming. Approval `{ priceReviewId? }`. Detail gains nullable `forwardJustification` and `refusalReason`. Queue item: `id, customerCode, customerName, sellerName, totalCents, availableLimitCents (may be negative), excessCents, justification, forwardedAt`. |
| Uniqueness | Not applicable.                                                                                                                                                                                                                                                                                                                                             |
| Listing    | Queue in API order (oldest forward first). Meus pedidos `status` accepts `AWAITING_FINANCE`, `APPROVED`, `REJECTED`.                                                                                                                                                                                                                                        |
| Update     | Forward `CREDIT_BLOCKED` -> `AWAITING_FINANCE`; approve `AWAITING_FINANCE` -> `APPROVED` -> `SUBMITTING` -> `SENT_TO_ERP` or `SUBMIT_ERROR`; refuse `AWAITING_FINANCE` -> `REJECTED` (final).                                                                                                                                                               |
| Deletion   | Not applicable.                                                                                                                                                                                                                                                                                                                                             |
| Errors     | Portuguese text for 400, 403, 404, 409, 422, and 502; no English on screen. Roles other than FINANCE on `/financeiro/fila` see "Você não tem acesso a esta página".                                                                                                                                                                                         |

## Acceptance criteria

- [ ] Given a credit-blocked order, when the seller forwards without a justification, then the screen asks for it and sends nothing.
- [ ] Given a filled justification, when the seller forwards, then the order shows Aguardando financeiro and the history shows the justification.
- [ ] Given finance, when it opens the queue, then it sees customer, seller, total, available limit, excess, and justification.
- [ ] Given an order in the queue, when finance approves, then it sees the ERP number and the order leaves the queue; the seller sees Enviado ao ERP and the approval in the history.
- [ ] Given a changed ERP price, when finance approves, then the price dialog opens and Confirmar sends the order.
- [ ] Given an order in the queue, when finance refuses with a reason, then the order leaves the queue and the seller sees Recusado with the reason.
- [ ] Given a seller or manager, when they open `/financeiro/fila`, then they see "Você não tem acesso a esta página".
- [ ] Given 390 px and keyboard only, when seller and finance run the whole flow, then there is no horizontal scrolling and every action is reachable.

## Technical constraints

- Design system v2 components (DESIGN.md, ADR 0003); the queue table becomes cards on a phone.
- Zod at the feature boundary; tests with MSW answers in the #34 shape.
- Reuse the F07 price dialog and submission states without copying; no feature imports another.
- `ApiClient` injection and TanStack Query; query keys include the session.
- No new dependencies.

## Context and references

- PRD: US-008, RN-03, RN-05, RN-08, RN-12, RN-13; prototype: finance queue and order detail.
- Backend #34: change `f08-finance-approval`, ADR 0020, `src/modules/orders/order-finance.schemas.ts`.
- Web: `order-tracking` (detail, listings, labels), `order-draft` (`PriceReview`, `submissionOutcome`), `order-cancellation` (detail slot pattern).

## Pending decisions

None. Settled with the task owner on 2026-12-11:

- D1: "Aprovado" uses info, "Recusado" uses error; DESIGN.md gains both rows.
- D2: the manager also forwards (the API allows it).
- D3: the forward action lives in the order detail and, by PM decision on
  2026-12-11, in the order builder's over-limit block, which recalculates the
  limit without a send and, still over it, sends the order so the API
  credit-blocks it (PM review 2026-12-11).
- D4: 502 says the approval stood and the seller may retry; 422 keeps the order in the queue with the reason; 409 says it was already decided and reloads.
- D5: the price dialog and the failed-send reading move to `src/shared`.
