---
title: Manager and finance see the whole team's orders - portal screen
date: 2026-12-10
owners: [thiagoac07]
tags: [f10, us-010, rn-08, orders, sprint-3]
related_specs: [openspec/changes/f10-team-orders/specs/order-tracking/spec.md]
related_adrs: []
---

# Manager and finance see the whole team's orders - portal screen

Task #36 of the Sprint 3 release guide (F10, US-010, Could; PRD §4.2), due
2026-12-11. Paired with the backend change `f10-team-orders` (`GET /orders` for
manager and finance with `sellerUserId`, `GET /orders/sellers`).

## Objective

The manager opens "Pedidos da equipe" and sees every seller's orders, filtering
by seller, customer, and status; finance sees the same, read-only (US-010,
§4.2). Sellers keep "Meus pedidos" as today.

## Scope

### Included

- Menu: "Pedidos da equipe" for the manager and finance; "Meus pedidos" for
  sellers. Finance gains `/pedidos` and the order detail.
- For the manager and finance: "Vendedor" column (the creator) and a "Vendedor"
  filter fed by `GET /orders/sellers`, kept in the address; the customer and
  status filters stay.
- The status filter gains "Aguardando financeiro", "Aprovado", and "Recusado"
  (#34 merged); DESIGN.md gains "Aprovado | info" and "Recusado | error".
- Finance sees no "Novo pedido", "Continuar montando", or "Tentar de novo".

### Out of scope / Non-goals

- The administrator listing orders; acting on another seller's order from the
  list; export.

## Rules and contract

| Item       | Definition                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------ |
| Fields     | Same order fields; the creator is the "Vendedor" column.                                                                 |
| Uniqueness | Not applicable                                                                                                           |
| Listing    | Newest first. Filters `vendedor` (address) → `sellerUserId`, plus `q` and `status`; sellers never see the seller filter. |
| Update     | Not applicable (finance reads only).                                                                                     |
| Deletion   | Not applicable                                                                                                           |
| Errors     | A failed sellers list keeps the page and the other filters usable.                                                       |

## Acceptance criteria

- [ ] Given orders of three sellers, when the manager opens Pedidos da equipe,
      then she sees all three sellers' orders, newest first, with the seller.
- [ ] Given finance, when it opens Pedidos da equipe and an order's detail, then
      it sees no action to build, edit, or send.
- [ ] Given the seller filter, when the manager chooses one, then the listing asks
      for `sellerUserId`, combinable with customer and status.
- [ ] Given a seller, then Meus pedidos stays the same and no seller filter shows.
- [ ] Given 390 px, then there is no horizontal scroll and the list is cards.

## Technical constraints

- v2 components (#31); `order-tracking` feature only.
- Screen tests with the API simulated and a Playwright + axe test.
- Finance statuses go right after "Bloqueado por crédito" so the open
  cancellation PR (#28, "Cancelado" after "Erro de envio") merges cleanly.

## Context and references

- Backend change `f10-team-orders`; F09 (#10) list and detail; PRD US-010,
  RN-08, §4.2.

## Pending decisions

None. Labels "Aprovado" (info) and "Recusado" (error) confirmed by the user on
2026-12-10.
