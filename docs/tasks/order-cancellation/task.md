---
title: Seller cancels a draft or credit-blocked order - portal screens
date: 2026-12-10
owners: [thiagoac07]
tags: [f08, rn-12, us-006, us-009, orders, sprint-3]
related_specs:
  [openspec/changes/order-cancellation/specs/order-cancellation/spec.md]
related_adrs: []
---

# Seller cancels a draft or credit-blocked order - portal screens

Task #38 of the Sprint 3 release guide (F08, RN-12, DistriLux request of
2026-12-02), due 2026-12-11. Paired with the backend change
`order-cancellation` (`POST /orders/:id/cancel`, `CANCELLED` status).

## Objective

DistriLux said a credit-blocked order does not expire and the seller cancels it
whenever they want. The PM added the Cancelled status to RN-12 on 2026-12-08.
The portal lets the seller cancel an order that has not left yet, from the
order detail and the order builder, and shows it as "Cancelado".

## Scope

### Included

- "Cancelar pedido" button in the order detail and in the order builder, for an
  order in Rascunho or Bloqueado por crédito that the user may edit.
- Confirmation dialog: "Cancelar este pedido? Ele não poderá ser enviado
  depois.", with an optional reason (at most 500 characters).
- After cancelling, the order detail with the "Cancelado" badge; the history
  shows who, when, and the reason.
- "Cancelado" in the status filter of Meus pedidos and in DESIGN.md's order
  status mapping.

### Out of scope / Non-goals

- Cancelling an order awaiting finance, submitting, sent to the ERP, or with a
  send error.
- Reopening a cancelled order.
- Finance screens (#35).

## Rules and contract

| Item       | Definition                                                                                                                                                |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | Reason: optional, at most 500 characters; sent as `reason` only when filled.                                                                              |
| Uniqueness | Not applicable                                                                                                                                            |
| Listing    | Meus pedidos offers "Cancelado" in the status filter.                                                                                                     |
| Update     | `POST /orders/:id/cancel` `{reason?}` → the order detail. Button only for `DRAFT` or `CREDIT_BLOCKED` with `canEdit`.                                     |
| Deletion   | Not applicable                                                                                                                                            |
| Errors     | 409 (the order changed meanwhile): message and the detail reloaded; other failures: "Não foi possível cancelar o pedido. Tente novamente." in the dialog. |

## Acceptance criteria

- [ ] Given a credit-blocked order, when the seller cancels and confirms, then
      the order shows "Cancelado" and the history shows who, when, and the
      reason.
- [ ] Given a draft in the builder, when the seller cancels, then the order
      detail shows "Cancelado".
- [ ] Given an order sent to the ERP or awaiting finance, then the button does
      not appear.
- [ ] Given Meus pedidos, when the seller filters by Cancelado, then the listing
      asks for `status=CANCELLED`.
- [ ] Given the 390 px screen, the dialog works by keyboard and passes axe.

## Technical constraints

- v2 components (#31): `Modal`, `Textarea`, `Button`, `Alert`.
- Screen tests with the API simulated (MSW) and a Playwright + axe test.

## Context and references

- Backend change `order-cancellation`; DistriLux meeting of 2026-12-02; PM
  decision of 2026-12-08.
- Existing screens: order detail with history (#10), order builder (F05).

## Pending decisions

None.
