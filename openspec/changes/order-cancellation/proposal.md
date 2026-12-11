## Why

F08 / RN-12: DistriLux said (2026-12-02) that a credit-blocked order does not
expire and the seller cancels it whenever they want; the PM added the Cancelled
status on 2026-12-08. The backend change `order-cancellation` adds
`POST /orders/:id/cancel`; the portal needs the button, the confirmation, and
the "Cancelado" status.

## What Changes

- "Cancelar pedido" in the order detail and the order builder for an order in
  Rascunho or Bloqueado por crédito that the user may edit, with a confirmation
  and an optional reason (at most 500 characters).
- After cancelling, the order detail shows the "Cancelado" badge, and its
  history shows who, when, and the reason.
- Meus pedidos offers "Cancelado" in the status filter.
- DESIGN.md's order status mapping gains "Cancelado".

Out of scope: cancelling orders that already left (awaiting finance,
submitting, sent, send error); reopening; finance screens (#35).

## Capabilities

### New Capabilities

- `order-cancellation`: cancelling a draft or credit-blocked order from the
  portal and showing the Cancelled status.

### Modified Capabilities

None.

## Impact

- Business: the seller closes an order that will not be sent (RN-12).
- Security: the button follows `canEdit`; the API enforces who may cancel.
- API contract: consumes `POST /orders/:id/cancel` and the `CANCELLED` status
  (backend `order-cancellation`); depends on that change being deployed.
- Code: `order-draft` (API function, mutation, dialog, builder button),
  `order-tracking` (detail button, status label, filter), DESIGN.md.
