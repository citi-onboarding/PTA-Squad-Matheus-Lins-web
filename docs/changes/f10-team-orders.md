---
change_id: f10-team-orders
date: 2026-12-10
status: in-progress
owners: [thiagoac07]
tags: [f10, us-010, rn-08, orders]
related_adrs: []
openspec_change: openspec/changes/f10-team-orders/
---

# Manager and finance see the whole team's orders - portal screen

## Objective

Task #36 (F10, US-010; PRD §4.2): the manager opens "Pedidos da equipe" and
sees every seller's orders, filtering by seller, customer, and status; finance
sees the same, read-only. Sellers keep "Meus pedidos".

## Change made

- `MyOrdersPage` takes a `team` view (title and table "Pedidos da equipe",
  "Vendedor" column, "Vendedor" filter from `GET /orders/sellers`);
  `src/app/routes/order-tracking-routes.tsx` turns it on for the manager and
  finance and keeps the seller in the address as `vendedor`.
- Role access gives `orders` to FINANCE; the menu reads "Pedidos da equipe" for
  the manager and finance (`labelFor`).
- The tracked statuses and labels gain "Aguardando financeiro" (warning),
  "Aprovado" (info), and "Recusado" (error) right after "Bloqueado por
  crédito"; DESIGN.md gains the two new rows.

## Resulting behavior

- The manager and finance see every order, newest first, with its seller; the
  seller filter combines with the customer and status filters.
- A seller keeps "Meus pedidos" without the seller filter.
- Finance opens the detail without "Continuar montando", "Tentar de novo", or
  "Novo pedido", and, like the manager, sees the customer's portal orders in
  the customer record.
- At 390 px the list is cards without horizontal scroll.

## Impact

- Depends on the backend change `f10-team-orders`; deploy it first.
- The open cancellation PR (#28) adds "Cancelado" after "Erro de envio": the
  finance statuses sit after "Bloqueado por crédito", so both merge without
  overlapping lines.

## Validations executed

- Red: `npx vitest run src/app/order-tracking.test.tsx` → `7 failed | 36
passed`; `npx playwright test e2e/order-tracking.spec.ts -g "Task #36"`
  failed on the missing "Pedidos da equipe" heading; typecheck and lint clean.
  The seller test (no seller filter) passed as a guard.
- Green and Refactor: `src/app/order-tracking.test.tsx` `43 passed (43)`;
  order-tracking and auth features with `src/app/customer-portal.test.tsx`
  `99 passed` and `55 passed`; `e2e/order-tracking.spec.ts` `10 passed`. Tests
  updated with the specification: the menu labels, the status filter options,
  the finance status labels, and finance seeing the customer's orders.
- `pnpm format:check`: "All matched files use Prettier code style!".
- `pnpm verify` as its steps (Windows load): typecheck and lint clean;
  `pnpm test --maxWorkers=2` `Test Files 71 passed (71)`, `Tests 992 passed
(992)`; `spec:validate` `23 passed, 0 failed`; `skills:check` passed.
- `pnpm build`: built.
- Real browser (Chromium, 390 px, keyboard for the filter) against the backend
  change's API with orders of three sellers in a disposable database: the
  manager and finance saw the three sellers' cards; choosing "Juliana Freitas"
  by keyboard set `?vendedor=5`, the API answered only her order and one card
  showed; the status filter offered "Aguardando financeiro"; finance's detail
  of a draft showed no action; no horizontal scrolling. Screenshots:
  [manager](assets/f10-team-orders/team-orders-manager-390.png),
  [finance detail](assets/f10-team-orders/team-orders-finance-detail-390.png).
- `openspec validate f10-team-orders --strict`: valid.

## Related artifacts

- Task: [task.md](../tasks/team-orders/task.md)
- Proposal: [proposal.md](../../openspec/changes/f10-team-orders/proposal.md)
- Spec: [order-tracking](../../openspec/changes/f10-team-orders/specs/order-tracking/spec.md)
- Design: [design.md](../../openspec/changes/f10-team-orders/design.md)
- Tasks: [tasks.md](../../openspec/changes/f10-team-orders/tasks.md)
- ADR: Not applicable. One page with a team view, a menu label, and status
  labels; local and reversible.

## Usage

As the manager or finance, open "Pedidos da equipe" and choose a seller in
"Vendedor".

## Implementation notes

- Archive after `f09-order-tracking` (capability `order-tracking`).
