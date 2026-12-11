---
change_id: f08-finance-approval
date: 2026-12-11
status: in-progress
owners: [FlavioNorberto]
tags: [f08, us-008, rn-03, rn-12, rn-13, finance, orders]
related_adrs: []
openspec_change: openspec/changes/f08-finance-approval/
---

# Forward to finance, the finance queue, and the decision

## Objective

A credit-blocked order had no way out in the portal: the seller could not ask
finance for an exception, and finance had no screen to approve or refuse one
(F08, US-008, RN-03, RN-12, RN-13; task #35). The portal now gives the seller
and the manager the forward, finance a queue with approval and refusal, and
the seller the decision on the order, on top of the backend change
`f08-finance-approval` (#34).

## Change made

- New feature `src/features/finance-approval`:
  - `api/` calls `POST /orders/:id/forward-to-finance`, `GET /finance/queue`,
    `POST /orders/:id/finance-approval`, `POST /orders/:id/finance-refusal`,
    and the order detail for the product descriptions of the price dialog;
    every answer is validated with Zod in `types/finance-approval.ts`.
  - `queries/finance-queries.ts` keys the queue by session (RN-08) and, after
    every forward, approval outcome (except the price review), and refusal,
    invalidates the `finance-queue`, `order-tracking`, and `orders` prefixes
    of the session (design D5).
  - `components/`: `ForwardToFinanceButton` and its dialog, `FinanceQueuePage`
    (table on desktop, cards below the breakpoint), `RefuseOrderDialog`,
    `FinancePriceReview`, and `NoteDialog`, used by both dialogs, which checks 1 to 500
    characters after trimming before any request.
  - `hooks/use-queue-approval.ts` runs the approval and its outcomes, one at
    a time: while it runs, every queue order's actions are disabled;
    `hooks/use-forward-order.ts` runs the forward, with the optional builder
    preparation (below).
  - `lib/finance-messages.ts` maps the shared submission outcome and the
    problem status to the finance texts of the spec (design D4).
- `src/shared`: the F07 price dialog moved to
  `components/price-review-dialog.tsx` (it takes a `describe(productCode)`
  function), and the submission problem schema and `submissionOutcome` moved
  to `lib/order-submission/` (design D3). `order-draft` imports them from
  there; its tests were the safety net for the move.
- `order-tracking`: labels "Aguardando financeiro" (warning), "Aprovado"
  (info), and "Recusado" (error); the three statuses in the Meus pedidos
  filter; "Justificativa do encaminhamento" and "Motivo da recusa" in the
  detail; and a `forwardAction` slot for a `CREDIT_BLOCKED` order, like
  `cancelAction`.
- `order-draft` (design D8): `OrderLimitBlock` takes an `action`;
  `OrderPage` and `OrderEditor` pass a `forwardAction(orderId, prepare)` slot
  to it. `useOrderEditing.prepareForward` waits for the pending item changes,
  reads the saved order from the query cache and resolves false when it is
  within the limit. Otherwise it recalculates the limit without a send
  (`api/refresh-order-customer.ts`, `POST /customers/:code/refresh`, then a new
  read of the order) and resolves false when the limit now covers the order or
  the ERP cannot be read, each with its message. Still over the limit, a
  `DRAFT` is sent through the F07 submission
  (`useOrderSubmission.sendAndRead`) and resolves true only on the credit
  block; a `CREDIT_BLOCKED` order resolves true without a send.
- `src/app`: route `/financeiro/fila`, "Fila do financeiro" menu entry and
  `role-access` page for FINANCE, and both slots (detail and builder) filled
  with `ForwardToFinanceButton`, so no feature imports another.
- DESIGN.md's order status mapping gains "Aprovado" and "Recusado" (D1).
- Merge with `develop` (2026-12-11): task #36 (`f10-team-orders`) had
  already added the three labels, the filter statuses, and the DESIGN.md rows
  with the same values, so this change keeps `develop`'s version of them and
  adds only the detail fields and the `forwardAction` slot to `order-tracking`.

## Resulting behavior

- **Forward from the detail:** the order's seller and the manager see
  "Encaminhar ao financeiro" on a credit-blocked order they may edit. A blank
  or over-500-character justification is refused in the dialog without a
  request; confirming sends the trimmed text, and the detail shows
  "Aguardando financeiro", the justification, and the forward in the history.
  API refusals keep the dialog open with the Portuguese message of each
  status (400, 403, 404, 409 with a new read, other).
- **Forward from the builder:** above the limit, "Enviar ao ERP" stays
  disabled and the limit block offers "Encaminhar ao financeiro" with the same
  dialog. Confirming waits for pending item changes; when the saved order is
  then within the limit, nothing is sent or forwarded, the dialog closes, and
  "Enviar ao ERP" is enabled. Otherwise the limit is recalculated with the
  ERP's current receivables, without a send (PM review 2026-12-11): when it
  now covers the order, nothing is sent or forwarded, the builder says "O
  limite atualizado cobre este pedido. Você já pode enviar ao ERP." and
  enables "Enviar ao ERP"; when the ERP cannot be read, nothing is sent and
  the builder says so. Still over the limit, a draft is sent, and when
  the API credit-blocks it the order is forwarded and its detail opens; a
  credit-blocked order is forwarded without a send. When the send ends any
  other way (sent to the ERP, price change, other failure), nothing is
  forwarded, the dialog closes, and the builder shows the F07 outcome. A
  forward failure after the block keeps the dialog open with its message.
  Within the limit there is no forward.
- **Queue:** `/financeiro/fila` lists the orders awaiting finance, oldest
  forward first, with customer, seller, total, available limit (negative
  shown as negative), excess, and justification in reais; loading, empty
  ("Nenhum pedido aguardando"), and error ("Não foi possível carregar a
  fila." with "Tentar de novo") states. Other roles see "Você não tem acesso a
  esta página" and no menu entry.
- **Approval:** one at a time: the order shows that it is sending, and
  "Aprovar" and "Recusar" are disabled on every queue order until the outcome
  is shown. Success
  shows the ERP number and the order leaves the queue; a changed price opens
  the price dialog and "Confirmar" approves again with the review; 502 says
  the approval stood but the send was not confirmed; 422 keeps the order in
  the queue with the reason; 409 says it was already decided and reloads.
- **Refusal:** a required reason (1 to 500 characters); success shows
  "Pedido #<id> recusado." and the order leaves the queue.
- **Decision on the order:** the three finance statuses read in Portuguese in
  the detail, history, Meus pedidos, and the customer's orders; Meus pedidos
  filters by them; the detail shows the justification and the refusal reason.

## Impact

- Routes and navigation: new `/financeiro/fila` and its FINANCE menu entry;
  the order detail and the order builder gain the forward action.
- Components and flows: `order-draft` and `order-tracking` take slots filled
  by `src/app`; the F07 price dialog and submission outcome now live in
  `src/shared` and serve both the builder and the queue. The seller's send
  behaves as before.
- API: consumes the four finance routes, the detail fields
  `forwardJustification` and `refusalReason`, and the statuses
  `AWAITING_FINANCE`, `APPROVED`, `REJECTED` of backend `f08-finance-approval`
  (#34). Until it is deployed, the queue shows its error state and the forward
  shows its failure message.
- Risk (accepted by the PM on 2026-12-11): the send before a builder forward
  is the real F07 send. The limit is recalculated first, so the order reaches
  the ERP only when the limit grows in the ERP between that check and the
  send; it is then within the limit (RN-03 holds) and is not forwarded.
  Closing the window needs an API that blocks a draft without a send.
- No new dependency, environment variable, or `VITE_*` value. Authorization
  stays in the API (RN-08).

## Validations executed

- Red of the builder forward (commit `50da6b0`):
  `pnpm exec vitest run src/app/finance-approval-builder.test.tsx` failed 7 of
  8 tests (the "no forward within the limit" test already passed), and the
  two new builder tests of `e2e/finance-approval.spec.ts` failed on the
  missing "Encaminhar ao financeiro" button.
- Green: `pnpm exec vitest run src/app/finance-approval-builder.test.tsx`
  `Tests 8 passed (8)`; the related app tests (`finance-approval`,
  `finance-approval-builder`, `order-builder`, `order-submission`,
  `order-tracking`) `Test Files 5 passed (5)`, `Tests 195 passed (195)`;
  `src/features/order-draft` `Tests 47 passed (47)`.
- Pending item changes before the forward: the test "waits for a quantity
  change still saving before it sends and forwards" passed; with the wait
  disabled it failed with
  `AssertionError: expected [ 'change', 'submit' ] to deeply equal [ 'change' ]`,
  and the wait was restored. The builder file then ran `Tests 9 passed (9)`.
- Refactor: the eight affected test files `Test Files 8 passed (8)`,
  `Tests 243 passed (243)`.
- Review fixes (tasks section 8), Red:
  `pnpm exec vitest run src/app/finance-approval.test.tsx -t "disables every order"`
  failed with `expect(element).toBeDisabled()` / "Received element is not
  disabled" (the other order's actions stayed enabled), and
  `pnpm exec vitest run src/app/finance-approval-builder.test.tsx -t "pending change brings"`
  failed twice: `expected [ {} ] to deeply equal []` (the draft was sent) and
  `expected [ Array(1) ] to deeply equal []` with the justification (the
  credit-blocked order was forwarded). Both files: `Tests 3 failed | 66 passed (69)`.
- Review fixes, Green: the same commands `Tests 1 passed` and `Tests 2
passed`; both files `Tests 69 passed (69)`; `order-builder`,
  `order-submission`, `order-tracking`, and `src/features/order-draft`
  `Test Files 6 passed (6)`, `Tests 176 passed (176)`;
  `pnpm exec playwright test e2e/finance-approval.spec.ts --workers=1`
  `6 passed`.
- Review fixes, Refactor: the eight affected test files
  `Test Files 8 passed (8)`, `Tests 245 passed (245)`.
- Second review: the "one approval at a time" test now waits for the outcome
  and checks that the other order's actions are enabled again; with the lock
  held on purpose (a temporary change, then restored) it failed with
  `expect(element).toBeEnabled()` / "Received element is not enabled";
  restored, `src/app/finance-approval.test.tsx` ran `Tests 58 passed (58)`.
- Limit check before the builder forward (PM review 2026-12-11, tasks
  section 9), after merging `develop`. Red:
  `vitest run src/app/finance-approval-builder.test.tsx` failed 6 of 14 (no
  refresh before the send: `expected +0 to be 1`; no "O limite atualizado
  cobre este pedido" or limit-check message; events
  `[ 'change', 'saved 10', 'submit' ]` without `'refresh'`). Green:
  `Tests 14 passed (14)`; `e2e/finance-approval.spec.ts`,
  `e2e/order-builder.spec.ts`, and `e2e/order-submission.spec.ts` with
  `--workers=1`: `18 passed`.
- `pnpm format:check`: "All matched files use Prettier code style!".
- `pnpm verify` as its steps (the machine runs out of memory with several
  workers): `pnpm typecheck` clean, `pnpm lint` clean, `pnpm spec:validate`
  `Totals: 25 passed, 0 failed (25 items)`, `pnpm skills:check` passed; the
  test step is the coverage run below.
- `pnpm test:coverage --maxWorkers=1`: `Test Files 75 passed (75)`,
  `Tests 1148 passed (1148)`; all files 95.73% statements, 93.23% branches,
  97.01% functions, 96.71% lines.
- `pnpm build`: `built in 9.91s`.
- `pnpm test:e2e --workers=1`: `135 passed`, `2 skipped` (the
  `admin-backend` tests, which need a real backend).
- `openspec validate f08-finance-approval --strict`: "Change
  'f08-finance-approval' is valid".
- Real browser (Chromium) against the local API on backend `develop` with
  #34: Patrícia forwarded draft #14 from the builder (sent, credit-blocked,
  forwarded); Fernanda (manager) forwarded #13; Sérgio (finance) approved #14,
  sent to the ERP as nº 70065, and refused #13. Screenshots:
  - [builder over the limit, 1366 px](assets/f08-finance-approval/builder-over-limit-1366.png)
  - [builder forward dialog, 1366 px](assets/f08-finance-approval/builder-forward-dialog-1366.png)
  - [detail awaiting finance, 1366 px](assets/f08-finance-approval/detail-awaiting-finance-1366.png)
  - [manager forward, blank justification, 1366 px](assets/f08-finance-approval/manager-forward-blank-justification-1366.png)
  - [finance queue, 1366 px](assets/f08-finance-approval/finance-queue-1366.png)
  - [refuse dialog, 1366 px](assets/f08-finance-approval/refuse-dialog-1366.png)
  - [queue after the refusal, 1366 px](assets/f08-finance-approval/queue-after-refusal-1366.png)
  - [empty queue, 393 px](assets/f08-finance-approval/queue-empty-393.png)
  - [builder over the limit, 393 px](assets/f08-finance-approval/builder-over-limit-393.png)
  - [builder forward dialog, 393 px](assets/f08-finance-approval/builder-forward-dialog-393.png)

## Related artifacts

- Task: [task.md](../tasks/finance-approval/task.md)
- Proposal: [proposal.md](../../openspec/changes/f08-finance-approval/proposal.md)
- Spec: [finance-approval](../../openspec/changes/f08-finance-approval/specs/finance-approval/spec.md)
- Design: [design.md](../../openspec/changes/f08-finance-approval/design.md)
- Tasks: [tasks.md](../../openspec/changes/f08-finance-approval/tasks.md)
- Backend: change `f08-finance-approval` (#34) in `PTA-Squad-Matheus-Lins-Backend`.
- ADR: Not applicable. The change adds a feature with its screens, reuses the
  existing detail slot pattern for the forward (also in the builder), and
  moves the price dialog and the submission outcome into the existing
  `src/shared` layer without a new pattern. It consumes an API contract the
  backend owns, adds no dependency or provider, and sets no security or
  compatibility invariant; every choice is local and reversible.

## Usage

- Seller or manager: on a credit-blocked order's detail, or in the builder
  when the total passes the limit, choose "Encaminhar ao financeiro", type the
  justification, and confirm.
- Finance: open "Fila do financeiro" in the menu, then "Aprovar" or "Recusar"
  (with the reason) on each order.

## Implementation notes

- Not specified: when a pending item change fails while the builder forward
  waits for it, the code closes the dialog without a send or a forward, and
  the builder shows the change error, as "Enviar ao ERP" does. The spec has no
  scenario for it, so no test covers it.
- Finance cannot retry a failed send after an approval; the retry is the
  seller's or manager's `POST /orders/:id/submit` (out of scope).
