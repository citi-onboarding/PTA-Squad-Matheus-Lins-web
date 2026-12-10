---
change_id: order-cancellation
date: 2026-12-10
status: in-progress
owners: [thiagoac07]
tags: [f08, rn-12, us-006, us-009, orders]
related_adrs: []
openspec_change: openspec/changes/order-cancellation/
---

# Seller cancels a draft or credit-blocked order - portal screens

## Objective

DistriLux said on 2026-12-02 that a credit-blocked order does not expire and the
seller cancels it whenever they want; the PM added the Cancelled status to
RN-12 on 2026-12-08. The portal lets the seller cancel an order that has not
left yet and shows it as "Cancelado".

## Change made

- `order-draft`: `cancelOrder` (`POST /orders/:id/cancel`), `useCancelOrder`
  (invalidates the builder, detail, history, and listing caches of the
  session), and `CancelOrderButton` with its v2 `Modal` dialog (text, optional
  "Motivo (opcional)" up to 500 characters, failure message, "Confirmar
  cancelamento"); the button sits next to "Salvar rascunho e sair" in the
  builder.
- `order-tracking`: the detail page takes a `cancelAction` slot, shown only for
  a `DRAFT` or `CREDIT_BLOCKED` order with `canEdit`; `src/app` composes it with
  `CancelOrderButton`, so no feature imports another. `CANCELLED` reads
  "Cancelado" (neutral) and closes the status filter.
- Both status enums accept `CANCELLED`; DESIGN.md's order status mapping gains
  "Cancelado | neutral".

## Resulting behavior

- From the detail or the builder, "Cancelar pedido" opens the confirmation
  "Cancelar este pedido? Ele não poderá ser enviado depois." with an optional
  reason; confirming shows the order detail with "Cancelado" and the history
  line with who, when, and the reason.
- No button for orders that already left or that the user may not edit.
- A reason over 500 characters is refused in the dialog without a request; a
  failed request shows "Não foi possível cancelar o pedido. Tente novamente.".
- Meus pedidos filters by "Cancelado" (`status=CANCELLED`).

## Impact

- Depends on the backend change `order-cancellation` (route and status); until
  it is deployed, a cancellation shows the dialog's failure message.
- No new route, dependency, or environment variable.

## Validations executed

- Red: `npx vitest run src/app/order-tracking.test.tsx src/app/order-builder.test.tsx -t "Task #38|Cancelado"`
  → the new tests failed on the missing "Cancelar pedido" button and
  "Cancelado" option; `npx playwright test e2e/order-tracking.spec.ts -g "Task #38"`
  failed on the missing button; typecheck and lint clean. The "no button for an
  order sent to the ERP" test already passed (it guards the rule).
- Green and Refactor: `src/app/order-tracking.test.tsx` `Tests 46 passed (46)` (with the
  "no button for an order awaiting finance" test added after review);
  `src/app/order-builder.test.tsx` and the order features `Tests 123 passed
(123)`; cancellation tests rerun after the refactor `7 passed`.
- `pnpm format:check`: "All matched files use Prettier code style!".
- `pnpm verify` as its steps (Windows load): typecheck and lint clean;
  `pnpm test --maxWorkers=2` `Test Files 64 passed (64)`, `Tests 744 passed
(744)`; `spec:validate` `20 passed, 0 failed`; `skills:check` passed.
- `pnpm build`: built.
- `npx playwright test e2e/order-tracking.spec.ts e2e/order-builder.spec.ts e2e/order-submission.spec.ts`:
  `22 passed` (includes the 390 px keyboard cancellation with axe). The other
  e2e files do not touch orders and were not run locally.
- Real browser (Chromium, 390 px, keyboard only) against the backend change's
  API with the development ERP data in a disposable database: draft #1
  cancelled from the detail with a reason ("Rascunho → Cancelado" and the
  reason in the history, button gone); a new order for the same customer came
  empty (#2); #2 cancelled from the builder without a reason, landing on its
  detail as "Cancelado"; Meus pedidos filtered by "Cancelado" showed #1 and
  #2; no horizontal scrolling. Screenshots:
  [dialog](assets/order-cancellation/cancel-dialog-390.png),
  [detail](assets/order-cancellation/cancelled-detail-390.png),
  [list](assets/order-cancellation/cancelled-list-390.png).
- `openspec validate order-cancellation --strict`: valid.

## Related artifacts

- Task: [task.md](../tasks/order-cancellation/task.md)
- Proposal: [proposal.md](../../openspec/changes/order-cancellation/proposal.md)
- Spec: [order-cancellation](../../openspec/changes/order-cancellation/specs/order-cancellation/spec.md)
- Design: [design.md](../../openspec/changes/order-cancellation/design.md)
- Tasks: [tasks.md](../../openspec/changes/order-cancellation/tasks.md)
- ADR: Not applicable. One dialog and one status label inside the order
  features, local and reversible, with no dependency or contract decision.

## Usage

Open a draft or credit-blocked order (detail or builder), choose "Cancelar
pedido", optionally type the reason, and confirm.

## Implementation notes

- The three finance statuses of #34 still show their raw value until the finance
  screens (#35) add their labels.
