---
change_id: f07-order-submission
date: 2026-12-03
status: in-progress
owners: [FlavioNorberto]
tags: [f07, us-007, rn-07, rn-12, orders]
related_adrs: []
openspec_change: openspec/changes/f07-order-submission/
---

# Send the order to the ERP from the order screen

## Objective

Let the seller send a built order to the ERP with one click and follow the
outcome on screen — ERP number, submission error with "Tentar de novo",
refusal, block, or price review — without ever being told to rebuild an order
whose submission is uncertain (F07, US-007, RN-07, RN-12).

## Change made

- `POST /orders/:id/submit` is called through the injected `ApiClient`
  (`api/submit-order.ts`); the 200 answer and the Problem Details body are
  validated with Zod (`types/order-submission.ts`).
- `lib/submission-outcome.ts` turns each failure into one screen state:
  price changed, credit, customer not active, ERP unavailable, invalid product,
  refusal, forbidden, conflict, or error.
- `hooks/use-order-submission.ts` holds the submission in `OrderPage`, so the
  outcome survives the order moving between the builder and the uncertain view.
  A ref blocks a second click before the button re-renders disabled. After any
  failure except 403 it re-reads the order.
- The builder gains `OrderSubmitButton`, `OrderSubmissionFeedback`, and the
  `PriceReview` dialog (design system `Modal`). Orders in SUBMITTING or
  SUBMIT_ERROR render `OrderSubmissionPending` instead of the read-only view.
- The order customer now carries `status`, shown as "Ativo", "Bloqueado", or
  "Inativo" when a submission is blocked by it.
- The portal layout shows a `Toast` for a `notice` passed in the navigation
  state; the success uses it on the order detail (F09), after merging with
  `f09-order-tracking`.

## Resulting behavior

- "Enviar ao ERP" is enabled only with items and a total within the limit.
- While sending, the button reads "Enviando ao ERP…", is disabled, and the
  screen shows "Não feche nem recarregue: o envio continua e não cria pedido em
  dobro". Two quick clicks send one request.
- A click while item changes are still saving waits for them, with the button
  busy, and then sends the saved order; if a change fails, nothing is sent
  (review fix: before it, the ERP could get the quantity before the change).
- Success: the order detail (`/pedidos/:id/detalhes`, F09) with "Pedido enviado
  ao ERP: nº [número]". Before F09 existed it was the customer record, as the
  task allowed.
- Price changed: a dialog lists each changed item with old and new price and the
  new total; "Confirmar" resubmits with `confirmPrices: true` and the review ID.
- Credit block: available limit, total, and "Passou R$ X do limite disponível";
  the order stays editable.
- Customer not active: "Cliente [status]: o pedido não foi enviado. O ERP só
  aceita pedidos de clientes ativos."; nothing sent.
- ERP unavailable: "O ERP não conseguiu conferir o pedido agora…".
- 403: "Você não tem mais acesso a este cliente.".
- Refusal by the ERP (`ERP_REFUSED`): the API reason, which is Portuguese, and
  the builder back. Other rejections (`INVALID_PRODUCT`, `INVALID_ITEMS`,
  `INVALID_AMOUNTS`, or an unknown code) show a fixed Portuguese text; their
  English API text is never shown.
- Submission error: "Não foi possível confirmar o envio ao ERP." with
  "Tentar de novo"; if the retry fails again, the stuck-order warning is added.
- An order reopened in SUBMITTING is only read: "Enviando ao ERP…" and the
  stuck-order warning. One reopened in SUBMIT_ERROR offers "Tentar de novo";
  nothing is sent without a click. A non-price 409 re-reads the order and shows
  the stuck-order warning.
- No submission state offers to build the order again (RN-07).

## Impact

- **Routes and navigation:** no new route. `/pedidos/:id` gains the submission
  states; success navigates to `/clientes/:code` with a navigation-state notice.
- **Components:** `PortalLayout` renders a notice toast from navigation state.
  No design system component was added.
- **API:** consumes the existing backend `POST /orders/:id/submit`; no contract
  change. `GET /customers/:code` is now expected to include `status`, which the
  backend already returns.
- **Compatibility:** an order in SUBMITTING or SUBMIT_ERROR no longer shows
  "não pode ser alterado".
- **Risk:** the shared client gives up after 10 s; a slow submission shows the
  submission error, and the retry meets 409 and the stuck warning, without a
  duplicate. Kept by decision (design, Risks).

## Validations executed

- `pnpm verify` — typecheck, lint, 340 tests, `spec:validate`, and
  `skills:check` passed ("✓ 7 skills citi-* espelhadas", "✓ Skills
  descobríveis pelo Claude Code e pelo Codex").
- `pnpm test:coverage` — 37 files, 340 tests passed; all files 97.02%
  statements, 94.93% branches, 97.11% functions, 98.01% lines.
- `pnpm build` — typecheck and `vite build` succeeded ("✓ built in 2.02s").
- Manual check on 2026-12-03 against the local backend and the challenge ERP:
  send, blocked customer, and 390 px passed; it found English API texts on
  screen, fixed afterwards. Re-run after the fix: `vitest` 340 passed,
  `playwright` F07 + F05 12 passed.
- `pnpm test:e2e` — 35 passed, including the 6 new F07 width and axe tests.
- `pnpm exec openspec validate f07-order-submission --strict` — "Change
  'f07-order-submission' is valid".
- `pnpm format:check` — reports 68 files, none from this change; the same count
  appears on `main` without it (CRLF line endings from `core.autocrlf=true` on
  Windows).

## Related artifacts

- Proposal: `openspec/changes/f07-order-submission/proposal.md`
- Specification: `openspec/changes/f07-order-submission/specs/order-draft/spec.md`
- Design: `openspec/changes/f07-order-submission/design.md`
- Tasks: `openspec/changes/f07-order-submission/tasks.md`
- ADRs: Not applicable — the decisions are local to the order screen and
  reversible (see Implementation notes).
- Backend contract: backend change `f07-order-submission`.

## Usage

Open an order at `/pedidos/:id` with items within the limit and click "Enviar
ao ERP".

## Implementation notes

- ADR evaluation: the change consumes an existing API contract, adds no
  dependency or provider, and its decisions (read-only reopening, stuck-warning
  triggers, notice via navigation state) are confined to the order screen and
  the portal layout and are reversible without migration. No trigger of
  `docs/adr/README.md` is reached.
- Manual reconciliation of a stuck order (`GET /v1/pedidos` by
  `referenciaPortal`) stays with the manager until the Sprint 3 task "Conferir
  no ERP o envio que ficou incerto".
- The customer-not-active status comes from the order's customer read, because
  the 422 carries no status (design decision 4, agreed on 2026-12-03).
- The backend writes most submission `detail` texts in English; only
  `ERP_REFUSED` is Portuguese. Translating them in the backend would let the
  screen show the API reason again.
