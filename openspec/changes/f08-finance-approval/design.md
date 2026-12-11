## Context

See proposal.md for the motivation and specs/finance-approval/spec.md for the
behavior. Current state that shapes the approach:

- `order-tracking` (#10) owns the order detail, its history, Meus pedidos, the
  customer's orders block, the status labels (`orderStatusView`), and the
  status filter (`TRACKED_ORDER_STATUSES`). Its Zod schemas already accept the
  three finance statuses but give them no label and no filter entry.
- `order-draft` (F05, F07) owns order changes: the seller's send, the price
  dialog (`PriceReview`), and the reading of a failed send
  (`submissionOutcome`, `submissionProblemSchema`). The cancel button
  (`order-cancellation`) reaches the detail through a slot composed in
  `src/app/routes/order-tracking-routes.tsx`.
- Features may not import each other; `src/app` composes them.
- The backend `f08-finance-approval` answers the approval with F07's
  `SubmittedOrder` and problem shapes, including `PRICE_CHANGED` with
  `priceReviewId`, `changes`, and `totalCents`. Finance may read
  `GET /orders/:id` (backend `order-access.ts`), but the portal's
  `/pedidos/:id/detalhes` page stays seller and manager only.

## Goals / Non-Goals

**Goals:** one new feature for the finance flow; the price dialog and the
failed-send reading shared by the seller's send and the approval without a
copy; no change to the F07 screens' behavior.

**Non-Goals:** a finance view of the order detail page; optimistic updates;
polling the queue.

## Decisions

### D1. New feature `finance-approval`

`src/features/finance-approval` holds the four API functions (forward, queue,
approve, refuse) with their Zod schemas, the queue query options, the
mutations, the forward dialog, the refusal dialog, and the queue page. Each API
function receives the injected `ApiClient`.

Rejected: placing the queue in `order-draft` (mixes two business capabilities
and breaks the capability-named spec folder); splitting forward into
`order-draft` and the queue into a new feature (one user story in two places).

### D2. Forward reaches the detail through a slot, like cancel

`OrderDetailPage` gains a `forwardAction` slot next to `cancelAction`, shown
only when the order is `CREDIT_BLOCKED` and `canEdit` (the API sets `canEdit`
for the owning seller and the manager). `src/app` passes the
`finance-approval` forward button into it. The detail page also renders
`forwardJustification` and `refusalReason`, added to its Zod schema as
nullable strings.

Rejected: importing the forward button inside `order-tracking` (feature
isolation). The order builder gets the same button through D8.

### D3. Promote the price dialog and the failed-send reading to `src/shared`

`PriceReview` moves to `src/shared/components/price-review-dialog.tsx` and
takes a `describe(productCode)` function instead of `order-draft`'s
`OrderItem[]`. `submissionOutcome` and the problem schema move to
`src/shared/lib/order-submission/` (one file each, no barrel). `order-draft`
imports them from there; its tests stay as the safety net for the move.
Finance gets the descriptions by reading the order detail (`GET /orders/:id`)
when the price dialog opens; while it loads, or if it fails, the dialog shows
the product code.

Rejected: a route slot that injects the `order-draft` dialog into the queue
(the dialog opens in the middle of the approval flow, so the slot would need
the outcome and callbacks threaded through `src/app`); a copy of the dialog
(forbidden by the task).

ADR: not created. The move is a local, reversible relocation into the existing
`src/shared` layer and introduces no new pattern; `citi-close-change` evaluates
it again at consolidation.

### D4. Finance-specific messages map the shared outcome

The approval reuses `submissionOutcome` for parsing and maps each kind to the
finance texts of the spec in a `finance-approval` message function; 502 maps
to "aprovado, mas não confirmado", not to the seller's stuck warning, because
finance cannot retry. Forward and refusal read the problem status (400, 403,
404, 409, other) with the same `ApiError`.

### D5. Cache after a decision

Every forward, approval outcome (except the price review), and refusal
invalidates `["finance-queue", sessionKey]`, `["order-tracking", sessionKey]`,
and `["orders", sessionKey]`, the same prefix invalidation `order-draft`
already uses. The queue key includes the session token (RN-08). The outcome
message is local state keyed by order id, so it survives the queue refetch.

### D6. Routing, menu, and labels

`role-access` gains the `finance-queue` page for `FINANCE`; the router adds
`/financeiro/fila` under `RequireRole("finance-queue")`, whose existing denial
text covers other roles; the menu adds "Fila do financeiro". `orderStatusView`
gains `AWAITING_FINANCE` warning, `APPROVED` info, `REJECTED` error, and
`TRACKED_ORDER_STATUSES` gains the three statuses after `SUBMIT_ERROR`, before
`CANCELLED`. DESIGN.md's order table gains "Aprovado" (info) and "Recusado"
(error).

### D7. Queue layout

Desktop (`xl` and up, like Meus pedidos) uses the v2 table; below it, each order is a card with
the same fields and actions, following the existing table-to-card pattern of
`order-table.tsx`. Actions are buttons named with the order number for screen
readers ("Aprovar pedido #12").

### D8. Forward from the order builder (PM decision 2026-12-11)

"Enviar" is disabled above the stored limit (F06/F07), so a seller rarely
reaches `CREDIT_BLOCKED` from the screen. The PM chose to offer the forward in
the over-limit block. `OrderLimitBlock` gains a `forwardAction` slot that
`src/app` fills with the `finance-approval` forward button, through
`OrderPage` and `OrderEditor`. `order-draft` passes the slot a
`prepare()` function: it waits for pending item changes and resolves false
without a send when the saved order is then within the limit (the dialog
closes and the builder offers "Enviar"). Otherwise it recalculates the limit
without a send (PM decision 2026-12-11, so "Encaminhar" never sends an order
the seller did not ask to send): `POST /customers/:code/refresh` reads the
customer's receivables from the ERP, and a new read of the order gives the
excess against that limit. When the limit now covers the order it resolves
false, and the builder shows "O limite atualizado cobre este pedido. Você já
pode enviar ao ERP." with "Enviar" enabled; when the ERP cannot be read it
resolves false with "Não foi possível conferir o limite no ERP agora. Nada foi
enviado. Tente de novo em alguns minutos.". Still over the limit, for a
`DRAFT`, it sends the order through the F07 submission and resolves whether
the answer was the credit block (422 `CREDIT_LIMIT_EXCEEDED`); for a
`CREDIT_BLOCKED` order it resolves without a send. The button forwards only when `prepare()`
reports the block, then opens the order detail. Any other send outcome stays
with the F07 submission, which shows it in the builder as before.

Rejected: enabling "Enviar" above the limit (changes F07 and makes the seller
send twice); a finance-approval copy of the send call (duplicates F07's send
and its RN-07 handling).

## Risks / Trade-offs

- [The limit grows in the ERP between the recalculation and the send, so the
  send before the forward reaches the ERP] → accepted by the PM on 2026-12-11:
  the window is the time between two requests, and the order is then within
  the limit, so RN-03 holds. The order is sent, nothing is forwarded, and the
  builder shows the result. Closing it needs an API that blocks a draft
  without a send (not in #34).

- [Moving F07 code can change the seller's send] → move first with no behavior
  change and run the `order-draft` tests before any new code.
- [The approval waits for the ERP] → that order shows that it is sending and
  every order's "Aprovar" and "Recusar" are disabled until the outcome is
  shown, so one outcome is on screen at a time and no order is approved twice.
  Rejected: parallel approvals with a message per order (more state, no gain
  for one finance user).
- [The description read for the price dialog fails] → the dialog falls back to
  the product code, which the API always sends.
- [Two finance users decide the same order] → the API answers 409; the screen
  says it was already decided and reloads the queue.

## Migration Plan

No data or deployment step. Depends on backend `f08-finance-approval` being
deployed; without it the queue read fails with the error state and the forward
shows its failure message. Rollback is reverting the pull request.
