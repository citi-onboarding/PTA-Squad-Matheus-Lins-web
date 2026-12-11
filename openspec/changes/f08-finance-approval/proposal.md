## Why

F08 (US-008, RN-03, RN-12, RN-13; task #35). A credit-blocked order has no way
out in the portal: the seller cannot ask finance for an exception, and finance
(Sérgio) has no screen to approve or refuse one. The backend change
`f08-finance-approval` (#34) already exposes the forward, the queue, the
approval with the ERP send, and the refusal; the portal needs the screens.

## What Changes

- Order detail of a `CREDIT_BLOCKED` order: "Encaminhar ao financeiro" for the
  order's seller and the manager, with a required justification (1 to 500
  characters after trimming).
- Order builder: the over-limit block offers the same "Encaminhar ao
  financeiro" (PM decision 2026-12-11). Confirming first recalculates the limit
  with the ERP's current receivables, without a send: when it now covers the
  order, nothing is sent and the seller is told to send it. Otherwise a draft
  is sent, which the API credit-blocks, and forwarded; an order already
  credit-blocked is only forwarded. "Enviar" stays disabled above the limit.
- New finance-only page `/financeiro/fila` ("Fila do financeiro" in the FINANCE
  menu): orders awaiting finance, oldest forward first, with customer, seller,
  total, available limit, excess, and justification; a table on desktop and
  cards on a phone. Actions "Aprovar" and "Recusar" (required reason, 1 to 500
  characters).
- Approve shows the send outcome: the ERP number, or a Portuguese message. A
  changed ERP price opens the same price dialog as the seller's send (F07);
  confirming approves again with `priceReviewId`. A failed send (502) says the
  approval stood and the seller may retry from the order; an approval stopped
  before the send (422) keeps the order in the queue with the reason; an order
  already decided (409) reloads the queue.
- Status labels: "Aguardando financeiro" (warning), "Aprovado" (info),
  "Recusado" (error) in the detail, the history, Meus pedidos, and the
  customer's orders; Meus pedidos filters by the three statuses.
- The order detail shows the forward justification and the refusal reason.
- Loading, empty ("Nenhum pedido aguardando"), and error states; 390 px with no
  horizontal scrolling; keyboard only.
- The F07 price dialog and the submission problem reading move to `src/shared`
  so both the order builder and the finance queue use them without copying.
- DESIGN.md's order status mapping gains "Aprovado" and "Recusado".

Out of scope: any API change (#34 is done); the app notice (F17), e-mail, or
push; a finance retry of a failed approved send (the API retry is the seller's
or manager's `POST /orders/:id/submit`); enabling "Enviar" above the limit;
queue pagination or search; expiry or approval limits.

## Capabilities

### New Capabilities

- `finance-approval`: forwarding a credit-blocked order to finance from the
  order detail or the order builder's over-limit block, the finance queue with approval and refusal, and the finance
  decision shown on the order (status labels, filter, justification, and
  refusal reason).

### Modified Capabilities

None. (`openspec/specs/` has no archived capability yet; the order-tracking
labels and filter that this change extends are specified here.)

## Impact

- Business: blocked orders can reach the ERP when finance approves, and the
  seller sees why an order was refused (US-008).
- Security: the menu entry and the page follow `role-access` (FINANCE only);
  the API enforces every rule (RN-08). Justifications and reasons are shown,
  never logged. No new `VITE_*` value.
- API contract: consumes `POST /orders/:id/forward-to-finance`,
  `GET /finance/queue`, `POST /orders/:id/finance-approval`,
  `POST /orders/:id/finance-refusal`, the detail fields `forwardJustification`
  and `refusalReason`, and the listing `status` values `AWAITING_FINANCE`,
  `APPROVED`, `REJECTED` (backend `f08-finance-approval`). Validated with Zod.
- Code: new `src/features/finance-approval`; `order-tracking` (labels, filter,
  detail fields, forward slot); `order-draft` (uses the promoted dialog and
  parser; forward slot in the over-limit block); `src/shared` (price dialog,
  submission problem); `src/app` (route, menu entry, `role-access` page, detail
  and builder slots); DESIGN.md.
