## Context

F05 (`f05-order-builder`) delivers the order screen in `src/features/order-draft`.
An order in SUBMITTING or SUBMIT_ERROR currently shows "Este pedido não está mais
em rascunho e não pode ser alterado". The backend change `f07-order-submission`
exposes `POST /orders/:id/submit` with body `{ confirmPrices?, priceReviewId? }`:

| Response                                                                                                                 | Meaning                                    |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| 200 `{ id, status: "SENT_TO_ERP", erpOrderNumber }`                                                                      | Accepted by the ERP                        |
| 409 `PRICE_CHANGED` with `priceReviewId`, `changes[{ productCode, oldUnitPriceCents, newUnitPriceCents }]`, `totalCents` | Price review required                      |
| 409 `SUBMITTING`, `SENT_TO_ERP`, `NOT_SUBMITTABLE`, `SUBMIT_ERROR` (reconciliation)                                      | Not submittable now                        |
| 422 `reason: CREDIT_LIMIT_EXCEEDED` with `availableLimitCents`, `totalCents`, `excessCents`                              | Credit block                               |
| 422 `reason: CUSTOMER_NOT_ACTIVE`                                                                                        | Customer block                             |
| 422 `reason: ERP_UNAVAILABLE` with `totalCents`, null limit and excess                                                   | ERP could not confirm                      |
| 422 other `code` (definitive refusal, `INVALID_PRODUCT`)                                                                 | Back to DRAFT                              |
| 502 `SUBMIT_ERROR`                                                                                                       | Uncertain outcome; retry with the same key |
| 401 / 403 / 404                                                                                                          | Session, access, missing order             |

Errors are Problem Details (`application/problem+json`).

## Goals / Non-Goals

**Goals:** one-click submission with every outcome state; never suggest
rebuilding an uncertain order (RN-07).

**Non-Goals:** order detail and list (F09); automatic ERP reconciliation
(Sprint 3); backend changes.

## Decisions

1. **Reopening reads, never submits.** An order opened in SUBMITTING or
   SUBMIT_ERROR is read with `GET /orders/:id`. SUBMITTING shows the stuck-order
   warning at once; SUBMIT_ERROR offers "Tentar de novo". Decided with the
   requester on 2026-12-03.
   - Rejected: re-posting `/submit` to "consult" the state, because from
     SUBMIT_ERROR the API would really dispatch to the ERP without a click.
   - Rejected: polling until a timeout before declaring the order stuck; it adds
     timers for no gain while the API offers no reconciliation yet.
2. **A non-price 409 re-reads the order.** Any 409 other than `PRICE_CHANGED`
   invalidates and reads the order; the screen renders from its status
   (SUBMITTING → stuck warning, SUBMIT_ERROR → stuck warning plus "Tentar de
   novo", SENT_TO_ERP → the existing read-only view).
3. **A second failed retry shows the stuck warning.** The screen keeps
   "Tentar de novo" and adds the warning; no "novo pedido" action is offered.
4. **Customer status comes from the order's customer.** The 422
   `CUSTOMER_NOT_ACTIVE` carries no status, so the screen shows the customer
   status already loaded with the order and a fixed Portuguese reason. Agreed
   with the requester on 2026-12-03.
   - Rejected: asking the backend for a new field; it widens the contract for a
     label the screen already has. To confirm with the task owner.
5. **403 shows "Você não tem mais acesso a este cliente."** It is rare
   (portfolio reassignment) and needs no navigation.
6. **Credit block keeps the F05 behavior.** The order stays on screen with the
   credit block shown, and the seller adjusts the items.
7. **Only `ERP_REFUSED` shows the API `detail`.** The backend writes it in
   Portuguese for the seller. Every other 422 `detail` (`CUSTOMER_NOT_ACTIVE`,
   `INVALID_PRODUCT`, `INVALID_ITEMS`, `INVALID_AMOUNTS`) is English, found in
   the manual check of 2026-12-03, so each gets a fixed Portuguese text, and an
   unknown code gets a generic one.
8. **Success returns to the customer record** until the F09 order detail exists.

## Risks / Trade-offs

- An order stuck in SUBMITTING only shows a warning; the manager reconciles by
  `GET /v1/pedidos?referenciaPortal` manually until Sprint 3 → documented in the
  warning text.
- The disabled button is a convenience; double-submission safety is the API's.
- The shared API client gives up after 10 s. A submission slowed by ERP
  retries shows the submission error; "Tentar de novo" then meets 409
  `SUBMITTING` and the stuck warning, without a duplicate. Kept as is by the
  requester on 2026-12-03; a longer submit timeout would be a spec change.

No ADR: the decisions are local to the order screen and reversible.
