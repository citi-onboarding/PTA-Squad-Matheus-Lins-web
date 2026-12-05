## Why

The seller can build an order in the portal (F05) but cannot send it to the
ERP. The seller must send an order with one click and see the outcome on the
screen: the ERP order number, a submission error with "Tentar de novo", a
refusal with its reason, or a price review (F07, US-007, RN-07, RN-12). The
backend submission route `POST /orders/:id/submit` (backend change
`f07-order-submission`) is merged, so the screen can be built now.

A second order for the same purchase carries a new Idempotency-Key, so if the
first submission reached the ERP, it creates a duplicate order (RN-07). The
screen therefore must never suggest rebuilding an order whose submission is
uncertain.

## What Changes

- The order screen gains "Enviar ao ERP", enabled when the order has valid
  items and the total fits the available limit.
- While sending, the button is disabled and the screen shows "Enviando ao ERP…"
  with "Não feche nem recarregue: o envio continua e não cria pedido em dobro".
- Outcomes of the submission:
  - success: toast "Pedido enviado ao ERP: nº [número]" and return to the
    customer record (the order detail belongs to "Meus pedidos");
  - price changed: a dialog with the changed items, old price, new price, the
    new total, and "Confirmar", which resubmits with the confirmed review;
  - blocked by credit (available limit, total, excess), by a customer that is
    no longer active (status and reason), or because the ERP could not confirm
    them;
  - definitive ERP refusal: the reason in Portuguese and back to building;
  - submission error: "Tentar de novo";
  - stuck order: the warning "Não refaça este pedido. O envio pode ter chegado
    ao ERP. Fale com a gerência para conferir antes de montar outro."
- An order reopened in SUBMITTING or SUBMIT_ERROR no longer shows "não pode
  ser alterado". The screen reads the order state (`GET /orders/:id`) without
  resubmitting: SUBMITTING shows the stuck-order warning, and SUBMIT_ERROR
  offers "Tentar de novo".

### In scope

- The calls to `POST /orders/:id/submit` and `GET /orders/:id`, with responses
  validated at the feature boundary.
- Layout at 390 px, 768 px, and 1280 px with design system components only.

### Out of scope

- The order list and order detail ("Meus pedidos", F09).
- Automatic ERP reconciliation of an uncertain submission (Sprint 3 task
  "Conferir no ERP o envio que ficou incerto").
- Any change to the backend contract.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `order-draft`: the order screen gains submission to the ERP and its outcome
  states. The capability is introduced by the pending change
  `f05-order-builder`; this change only adds requirements.

## Impact

- **Business:** the seller completes an order without leaving the portal, and
  an uncertain submission is never turned into a duplicate ERP order (RN-07).
  Amounts are shown in reais (RN-13).
- **Security:** calls go through the shared API client with Bearer
  authentication; any 401 returns to the login (ADR 0005). The screen never
  calls the ERP (RN-14) and authorization stays with the API (RN-08).
- **API contract:** consumes the existing `POST /orders/:id/submit` and
  `GET /orders/:id`; no contract change.
- **Code:** `src/features/order-draft` (API function, mutation, order screen
  states). No new dependency.
