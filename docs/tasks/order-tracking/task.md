---
title: My orders screen and customer orders block (F09)
date: 2026-12-03
owners: [thiagoac07]
tags: [f09, us-009, orders, rn-08, rn-12, rn-13]
related_specs:
  [openspec/changes/f09-order-tracking/specs/order-tracking/spec.md]
related_adrs: [ADR-0001]
---

# My orders screen and customer orders block (F09)

## Objective

A seller must answer a customer about an order without calling anyone (US-009,
EP-04): see their orders, the status of each, and its change history. The portal
has no order list today. This task adds the "Meus pedidos" screen, the order
detail with items and history, and the "Pedidos deste cliente no portal" block
in the customer record.

## Scope

### Included

- "Meus pedidos" at `/pedidos`, in the menu for sellers and managers: newest
  first, each order with customer, date, total, status, ERP number, and creator.
  - A text filter by customer name or code and a status filter, both kept in
    the URL.
  - Empty state "Você ainda não tem pedidos"; a distinct "no match" state when
    filters are applied.
- Order detail at `/pedidos/:id/detalhes`: customer, status, total, ERP number,
  source, creator, items (description, quantity, unit, price, subtotal), and the
  history (from, to, date and time, who, note).
  - "Continuar montando" for a DRAFT or CREDIT_BLOCKED order and "Tentar de
    novo" for a SUBMIT_ERROR order, only when the API reports the user may edit
    it. Both open the order screen `/pedidos/:id`.
- "Pedidos deste cliente no portal" in the customer record: number, date,
  status, and total; each opens the detail.
- Status labels: Rascunho, Bloqueado por crédito, Enviando, Enviado ao ERP,
  Erro de envio, with the DESIGN.md variants.

### Out of scope / Non-goals

- A manager view of every order (US-010) and pagination.
- Sending or re-sending to the ERP from these screens: "Tentar de novo" only
  navigates; the send flow belongs to the card "Envio do pedido na tela"
  (provisional decision 2026-12-03).
- Changes to the order builder (`/pedidos/:id`, F05) beyond what linking to it needs.
- An automatic expiry or cancellation of CREDIT_BLOCKED orders: none exists
  (confirmed by DistriLux on 2026-12-02).

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | From the backend: list items `id`, `customerCode`, `customerName`, `createdAt`, `totalCents`, `status`, `erpOrderNumber`, `source`, `createdBy { id, name }`; detail adds `items`, `canEdit`; history `from`, `to`, `at`, `user`, `note`. Money in reais (`R$ 1.234,56`, RN-13); dates and times in America/Recife. A null ERP number shows "—" with an accessible "sem número do ERP". |
| Uniqueness | Not applicable.                                                                                                                                                                                                                                                                                                                                                                         |
| Listing    | Order as returned by the API (newest first). Text filter sent as `q` after trimming, at most 100 characters; status filter sent as `status`; the customer block sends `customerCode`.                                                                                                                                                                                                   |
| Update     | Not applicable: read only. Actions appear only with `canEdit`.                                                                                                                                                                                                                                                                                                                          |
| Deletion   | Not applicable.                                                                                                                                                                                                                                                                                                                                                                         |
| Errors     | 401 returns to the sign-in page (ADR 0005 in the backend). 403 on the detail shows "Você não tem acesso a este pedido"; 404 "Pedido não encontrado"; other failures a retryable error. An address id that is not a positive whole number is "Pedido não encontrado" without a request.                                                                                                  |

## Acceptance criteria

- [x] Given a seller, when they open Meus pedidos, then they see their orders and their portfolio's orders, newest first, with customer, date, total, status, ERP number, and creator.
- [x] Given an order created by the manager for a customer of Patrícia's portfolio, when Patrícia opens Meus pedidos or the customer record, then she sees it with the manager as creator, and its detail shows neither Continuar montando nor Tentar de novo.
- [x] Given part of a customer name or a status, when the filter is applied, then only matching orders appear.
- [x] Given a customer record with portal orders, when it loads, then it lists number, date, status, and total, and each opens the detail.
- [x] Given an order, when its detail opens, then it shows items with quantity and unit, and the history with date, time, and who changed it.
- [x] Given an editable order the user may edit, when its detail opens, then Continuar montando (DRAFT or CREDIT_BLOCKED) or Tentar de novo (SUBMIT_ERROR) leads to the order screen.
- [x] Given no orders, when Meus pedidos opens, then "Você ainda não tem pedidos" appears.
- [x] Given widths of 390, 768, and 1280 px, when the screens open, then the layout adapts without horizontal scrolling and uses only design-system components.

## Technical constraints

- Calls through `src/shared/lib/api` with the session's auth headers and 401 handling; responses validated with Zod at the feature boundary.
- New feature folder `src/features/order-tracking/`; features do not import other features, so the customer record receives the orders block from `src/app`.
- Query keys include the session and every filter.
- Design system only (DESIGN.md, ADR 0001): `ResponsiveTable`, `StatusBadge`, `Timeline`, `Card`, `Input`, `Button`, `Alert`, `LoadingIndicator`. A missing variant is added to the design system and documented in DESIGN.md in the same pull request.
- Mobile first; 390, 768, and 1280 px; touch targets of at least 44 px.
- Component tests with MSW; e2e with axe for the new route.
- Depends on the backend change `f09-order-tracking` (same feature) and on web PR #9 (`/pedidos/:id`), which this branch builds on.

## Context and references

- PRD v1.1: US-009, EP-04, RN-08, RN-12, RN-13, sections 4.2 and 7.1.
- `openspec/specs/customer-lookup`, `openspec/specs/portal-shell`, change `f05-order-builder`.
- DESIGN.md "Domain status mapping" and "Status timeline".
- Backend change `f09-order-tracking`.

## Pending decisions

None. The listing rule was decided on 2026-12-02 (option B). Navigation-only
"Tentar de novo", the detail address, and building on PR #9 were decided by the
developer on 2026-12-03 under the owner's delegation and may be revised in
review.
