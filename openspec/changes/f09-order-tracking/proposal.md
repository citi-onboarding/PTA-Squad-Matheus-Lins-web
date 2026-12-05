## Why

A seller must answer a customer about an order without calling anyone (F09,
US-009, EP-04). The portal can build an order (F05) but has nowhere to see the
orders afterwards: no list, no status, no history. The backend change
`f09-order-tracking` adds the listing, the widened detail, and the history;
this change gives sellers and managers the screens.

## What Changes

- Add "Meus pedidos" (`/pedidos`) to the menu of sellers and managers: the
  orders the API returns, newest first, with customer, date, total, status, ERP
  number, and creator, filtered by customer text and by status, both kept in
  the address.
- Add the order detail (`/pedidos/:id/detalhes`): customer, status, total, ERP
  number, source, creator, items with quantity and unit, and the status history
  with from, to, date and time, who, and note.
- Offer "Continuar montando" on a DRAFT or CREDIT_BLOCKED order and "Tentar de
  novo" on a SUBMIT_ERROR order only when the API says the user may edit it;
  both open the order screen `/pedidos/:id` (F05). Seeing is not editing.
- Add "Pedidos deste cliente no portal" to the customer record of sellers and
  managers: number, date, status, and total, each opening the detail.
- Show order statuses as Rascunho, Bloqueado por crédito, Enviando, Enviado ao
  ERP, and Erro de envio, with the DESIGN.md variants.
- Add a generic responsive table and a detailed status timeline to the design
  system and document them in DESIGN.md.

Out of scope: a manager view of every order (US-010), pagination, sending or
re-sending to the ERP from these screens (the card "Envio do pedido na tela";
"Tentar de novo" only navigates), changes to the order builder beyond linking
to it, and order expiry (none exists, confirmed 2026-12-02).

## Capabilities

### New Capabilities

- `order-tracking`: the user's order list with filters, the order detail with
  items, history and allowed shortcuts, and the customer's portal orders in the
  customer record.

### Modified Capabilities

None. The menu and the customer record have no consolidated spec yet
(`openspec/specs/` is empty); their new entries are specified in
`order-tracking`.

## Impact

- **Business**: sellers follow orders alone; managers see the orders they
  created; credit-blocked orders stay visible until acted on.
- **API contract**: consumes `GET /orders`, `GET /orders/:id` (new fields:
  `customerName`, `source`, `erpOrderNumber`, `createdAt`, `createdBy`,
  `canEdit`), and `GET /orders/:id/history` from backend `f09-order-tracking`;
  every response is validated with Zod.
- **Security**: authorization stays in the API (RN-08); the portal shows
  shortcuts from `canEdit` only and never decides access itself. The session
  token keys the cache, as in F04 and F05; no personal data is logged.
- **Routes and navigation**: new `/pedidos` and `/pedidos/:id/detalhes`; a new
  menu entry; the customer record gains a block.
- **Design system**: two shared components and their DESIGN.md entries.
- **Dependencies**: builds on web PR #9 (`/pedidos/:id`) and needs the backend
  change deployed; no new package.
