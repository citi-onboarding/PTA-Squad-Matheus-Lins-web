## Why

Today the record's Novo pedido only opens a provisional page, so the seller
still cannot build an order in the portal. The seller must build an order of up
to 10 items in under 3 minutes, always seeing the total and the available limit,
and know at once whether the order fits the limit (F05, F06, US-005, US-006,
RN-01 to RN-06). The backend order draft API (PR #13) is merged, so the screen
can be built now.

## What Changes

- `/pedidos/novo?cliente=<code>` stops being provisional. It creates the
  seller's draft for the customer, or reopens the open order (DRAFT or
  CREDIT_BLOCKED), and moves to `/pedidos/<id>`. Opening that address again
  resumes the draft.
- The new order screen shows:
  - "Rascunho #id salvo automaticamente às HH:MM";
  - product search, where Enter adds the first active product;
  - items with an editable quantity (whole number from 1 to 9999), subtotal,
    remove, and the counter n/50;
  - the limit box: available limit, total, available after the order, and a
    usage bar; beside the items on wide screens and fixed in the footer on a
    phone.
- Every change is saved through the API. A repeated product sums on its line
  with "[código] já estava no pedido: quantidade somada".
- Over the limit, the screen shows the available limit, the total, and "Passou
  R$ X do limite disponível", and says the order cannot be sent. A CREDIT_BLOCKED
  order opens with that block, and its first change returns it to Rascunho.
- "Salvar rascunho e sair" returns to the customer record.
- A failed change keeps the last saved order on screen with a message.

### In scope

- The screen, its routes, and the calls to `POST /orders`, `GET /orders/:id`,
  the item routes, and `GET /products`.
- Layout at 390 px, 768 px, and 1280 px with design system components only.

### Out of scope

- The Enviar button, submission states, and the ERP price check at submission
  (next task). Decided by the task owner on 2026-12-02: no send button, only the
  over-limit notice.
- Forwarding to finance (US-008), lists of orders, and states after submission.
- Any backend change.

## Capabilities

### New Capabilities

- `order-draft`: building an order draft on the portal's new order screen,
  including the limit block (US-005, US-006).

### Modified Capabilities

None. The `customer-lookup` requirement "Novo pedido follows the customer
status" keeps its address (`/pedidos/novo?cliente=<code>`). That address now
opens the order screen specified in `order-draft`. The wording "provisional" in
the unarchived `f04-customer-portal` change describes the page before this
change.

## Impact

- **Business:** the seller builds and resumes orders in the portal and sees the
  limit block before trying to send (RN-03).
- **API contract:** consumes existing backend routes from PR #13 without changes.
  The order and product answers are validated with Zod.
- **Security:** calls go through the shared API client with the Bearer session
  (backend ADR 0005). Authorization and the open-order rule stay in the API (RN-08). The
  portal never calls the ERP (RN-14).
- **UX and accessibility:** total and limit always visible, a fixed footer at
  390 px, labelled fields, keyboard use, and touch targets of at least 44 px.
- **Code:** a new feature `src/features/order-draft` and routes in `src/app`.
- **Documentation:** task, change summary.
