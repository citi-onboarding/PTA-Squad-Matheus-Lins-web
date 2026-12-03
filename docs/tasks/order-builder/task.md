---
title: Build an order on the new order screen with the credit limit block
date: 2026-12-02
owners: [thiagoac07]
tags: [F05, F06, US-005, US-006, RN-01, RN-02, RN-03, RN-04, RN-06, order-draft]
related_specs:
  - openspec/changes/f05-order-builder/specs/order-draft/spec.md
related_adrs: [ADR-0001, ADR-0002, ADR-0005]
---

# Build an order on the new order screen with the credit limit block

## Objective

The seller builds an order of up to 10 items in under 3 minutes, always seeing
the order total and the customer's available limit. Without any extra step, the
seller knows whether the order fits the limit (F05, F06, US-005, US-006). The
order draft API already exists in the backend (PR #13); this task builds the
screen on top of it.

## Scope

### Included

- The new order screen. It opens from the record's Novo pedido button, which
  creates the draft or reopens the seller's open order for that customer, and
  from the order link, which resumes the draft.
- "Rascunho #id salvo automaticamente às HH:MM", from the order's last save.
- Product search. It shows active products with code, description, unit, and
  price. Enter adds the first result. Each added product starts with quantity 1.
- Order items:
  - the quantity can be edited on its line;
  - subtotal per line and a remove action;
  - the item counter "Itens do pedido (n/50)".
- The limit box: available limit, order total, available after the order, and a
  usage bar. It sits beside the items on wide screens and in a footer fixed at
  the bottom of the screen on a phone.
- The limit block on the same screen. When the total is above the available
  limit, the screen shows the available limit, the total, and how much it went
  over, and says the order cannot be sent (US-006).
- The "Salvar rascunho e sair" button.

### Out of scope / Non-goals

- The Enviar button, its submission states, and the new ERP price check at
  submission. They belong to the task "Envio do pedido na tela: estados, Tentar
  de novo e preço novo". Decided on 2026-12-02: this task shows no send button,
  only the over-limit notice.
- Forwarding an order to finance (US-008).
- Any backend change. The screen only uses the existing order and product
  routes.
- A list of orders or drafts, and orders in states after submission.
- Importing items from documents (US-018).

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fields     | Quantity is a whole number from 1 to 9999. An invalid quantity is not sent, and the line explains the rule. An order has at most 50 items (RN-06).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Uniqueness | One open order per seller and customer. `POST /orders` answers 200 with the existing order, possibly `CREDIT_BLOCKED`, or 201 with a new draft. Adding a product already in the order sums its quantity on the same line and shows "[código] já estava no pedido: quantidade somada".                                                                                                                                                                                                                                                                                                                                                                  |
| Listing    | Product search uses `GET /products?q=`, which returns only active products (RN-04).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Update     | Every change goes to the API, so the draft survives leaving and coming back. The screen shows what each answer returns: items, total, available limit, excess, status, and save time. The block uses `totalCents`, `availableLimitCents`, and `excessCents` from the order and never calls the ERP. The message is "Passou R$ X do limite disponível". A `CREDIT_BLOCKED` order opens with the block visible, and its first item change returns it to DRAFT. The block has no deadline. Money is shown in reais (RN-13) and times in America/Recife.                                                                                                   |
| Deletion   | Removing an item deletes its line through the API.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Errors     | Network or server failure on a change: the screen keeps the last saved order and says the change was not saved. 422: "O pedido não aceitou a alteração. Confira se o cliente e o produto continuam ativos e se o pedido tem menos de 50 itens." The API uses 422 for a 51st item, an inactive product, and an inactive customer without telling them apart (decided on 2026-12-02). A failed product search says so and keeps the order as saved. 400: a line above 9999 units. 409: the order can no longer be changed. 403 and 404: the existing access or not-found messages. 401: the existing session rule returns to sign-in (backend ADR 0005). |

## Acceptance criteria

- [ ] Given an active customer, when the seller searches products, then only
      active products appear, with code, description, unit, and price.
- [ ] Given search results, when the seller presses Enter, then the first
      product is added with quantity 1.
- [ ] Given a product already in the order, when it is added again, then its
      quantity is summed on the same line and the screen says "[código] já
      estava no pedido: quantidade somada".
- [ ] Given any change to the items, when it is saved, then the total, the
      available after the order, the excess, and the save time update on the
      same screen.
- [ ] Given a quantity outside 1 to 9999 or not a whole number, when the seller
      enters it, then it is not sent and the line explains the rule.
- [ ] Given a total above the available limit, when an item changes, then the
      screen shows the available limit, the total, and "Passou R$ X do limite
      disponível", and says the order cannot be sent.
- [ ] Given an order of the customer in CREDIT_BLOCKED, when the seller clicks
      Novo pedido, then that order opens with the block visible, and when an
      item changes it returns to Rascunho.
- [ ] Given a draft, when the seller leaves and comes back, then the items are
      still there.
- [ ] Given a change that fails on the network, when it finishes, then the last
      saved order stays on screen with a message that the change was not saved.
- [ ] Given "Salvar rascunho e sair", when it is activated, then the seller goes
      back to the customer record and the draft is kept.
- [ ] Given a 390 px screen, when the seller builds the order, then the total
      and the available limit stay fixed in the footer.
- [ ] Given widths of 390 px, 768 px, and 1280 px, when the screen opens, then
      the layout fits without horizontal scroll, text is not cut, touch targets
      are at least 44 px, and only design system components are used.

## Technical constraints

- Only the portal API. Component tests cover building the order, the limit
  block, and the network error.
- Calls go through `src/shared/lib/api` with `getAuthHeaders` and
  `onUnauthorized` from sign-in (Sprint 1); a 401 returns to sign-in (backend ADR 0005).
- API data is validated with Zod at the feature boundary. Query keys include the
  session key (RN-08).
- Design system only: the components, tokens, and patterns of `DESIGN.md` and
  ADR 0001. A missing component is added to the design system and documented in
  `DESIGN.md` in the same PR.
- Mobile first, checked at 390 px, 768 px, and 1280 px.
- A feature does not import another feature. No new dependency.

## Context and references

- PRD: US-005, US-006, RN-01 to RN-06; prototype screen "Novo pedido"; KPI of
  under 3 minutes for an order of up to 10 items.
- Backend: PR #13 (`f05-order-draft`): `POST /orders`, `GET /orders/:id`, item
  routes, and `GET /products`. PR #12 (`f06-credit-guard`) covers the limit
  rule.
- Web: change `f04-customer-portal`, where the record's Novo pedido opens the
  provisional `/pedidos/novo?cliente=` page.
- Next task: "Envio do pedido na tela: estados, Tentar de novo e preço novo".

## Pending decisions

None. The task owner resolved on 2026-12-02 that this task shows no send button,
only the over-limit notice.
