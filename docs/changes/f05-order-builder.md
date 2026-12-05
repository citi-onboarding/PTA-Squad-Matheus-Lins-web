---
change_id: f05-order-builder
date: 2026-12-02
status: in-progress
owners: [thiagoac07]
tags: [F05, F06, US-005, US-006, RN-01, RN-03, RN-04, RN-06, order-draft]
related_adrs: []
openspec_change: openspec/changes/f05-order-builder/
---

# Build an order on the new order screen with the credit limit block

## Objective

Let the seller build an order of up to 10 items in under 3 minutes, always
seeing the total against the available limit, and know at once whether it fits
(F05, F06, US-005, US-006). Before this change, the record's Novo pedido opened
only a provisional page.

## Change made

- A new feature, `src/features/order-draft`:
  - Zod schemas for the backend order draft contracts (PR #13);
  - seven API functions: create or reopen an order, read it, add, change, and
    remove items, search products, and read the customer name;
  - query options keyed by session;
  - the screen components.
- `useOrderChanges` (`queries/`) only sends the item changes and writes the
  cache; `useOrderEditing` (`hooks/`) keeps the screen state on top of it, with
  the RN-06 refusal and the sum notice as pure rules in `lib/order-view.ts`.
  `useOpenOrder` (`queries/`) and `useProductSearch` (`hooks/`) hold the open and
  the search, so the components only render.
- Order queries and mutations use `networkMode: "always"`: offline, a change
  fails at once with the network message instead of waiting silently.
- The fixed footer sets the page's `scroll-padding-bottom` to its height, so a
  control focused with Tab is scrolled above it.
- Each item change is a mutation.
  - On success it writes the answered order into the order's cache entry, so
    items, totals, status, and save time come from one source with no second
    `GET`.
  - On failure the cache keeps the last saved order, and the error is mapped to
    a message.
  - The mutations of one order share a mutation `scope`, so they run one after
    another and a late answer never overwrites a newer one.
  - Failures are counted per product, so only the failed line shows its saved
    quantity again.
  - The error message and the repeated-product notice are set by each change's
    own callbacks, so a failed change explains itself even while another change
    waits in the queue.
- Each quantity field keeps the typed text and commits it on blur or Enter,
  only when it is a whole number from 1 to 9999.
  - It resets only for its own saved quantity or its own failed change.
  - It never sends again a quantity still waiting for its answer, and compares a
    new value with the last one asked for, so going back to the saved quantity
    while a change waits is still sent.
  - Adds still in the queue count as already in the order for the sum notice,
    and new products in the queue count toward the 50 items.
- The product search shows only results of the text typed now.
  - Enter before they arrive searches the text at once and adds its first
    result; more Enter presses while it waits are ignored, and it is dropped when
    the text changes before the results arrive or when the seller leaves the
    screen.
  - It shows "Buscando produtos…" and its own failure message.
- Routes in `src/app`:
  - `/pedidos/novo` replaces the provisional page. It posts once, seeds the
    order cache, and moves to `/pedidos/:id` with `replace`.
  - `/pedidos/:id` is new. An id that is not a whole number shows "Pedido não
    encontrado" without a request.
  - Both stay under `RequireRole("new-order")`.
- Design system additions, documented in `DESIGN.md`:
  - `MobileActionBar` `fixed`: a labelled region fixed at the bottom with the
    safe area, hidden from 1024 px;
  - `Input` `labelDetail`, `inputMode`, `onKeyDown`, `onBlur`, and `inputRef`;
  - `Button` `ariaLabel`;
  - `formatRecifeTime`.

- **Design system review (2026-12-03):** the limit block uses the warning variant of `Alert`, because DESIGN.md maps "Bloqueado por crédito" to warning and keeps credit restrictions apart from errors. The footer usage bar uses the 8 px `progress-track` height, like the side box.

## Resulting behavior

- **Opening:**
  - Novo pedido for an active customer creates the draft, or reopens the open
    DRAFT or CREDIT_BLOCKED order, at `/pedidos/<id>`. Opening that address
    again shows the saved items.
  - Without a customer, the page asks the seller to choose one in the search.
  - 422, 403, and 404 show "Este cliente não está ativo: novos pedidos não são
    permitidos.", "Você não tem acesso a este cliente", and "Cliente não
    encontrado".
  - For an order at `/pedidos/<id>`, 403 shows "Você não tem acesso a este
    pedido" and 404 shows "Pedido não encontrado". `/pedidos/abc` and
    `/pedidos/0` show "Pedido não encontrado" without a request.
  - Other failures show "Não foi possível abrir o pedido." or "Não foi possível
    carregar o pedido.", with "Tentar de novo".
  - An order no longer in draft shows "Este pedido não está mais em rascunho e
    não pode ser alterado." with no editing.
- **Save line:** "Rascunho #42 salvo automaticamente às 12:08", or "Pedido #42
  bloqueado por limite · salvo às 12:08", in Recife time.
- **Product search:**
  - shows active products with code, unit, price, and description, only for
    the text typed now;
  - Enter adds the first result with quantity 1, also when pressed before the
    results arrive, clears the field, and keeps the focus;
  - accepts at most 100 characters, the API limit;
  - shows "Buscando produtos…", "Nenhum produto ativo encontrado.", and "Não
    foi possível buscar produtos. Tente de novo."
- **Items:**
  - a repeated product sums on its line, with "P0101 já estava no pedido:
    quantidade somada";
  - a quantity change updates the subtotal, total, available after the order,
    and save time;
  - an invalid quantity is not sent and shows "Use um número inteiro de 1 a
    9999";
  - Enter followed by blur sends one change;
  - changes of one order are saved in sequence;
  - what is typed in one line survives the answer of another;
  - Remover deletes the line;
  - the heading counts "Itens do pedido (n/50)", and a 51st item shows "Um
    pedido tem no máximo 50 itens".
- **Limit box ("Limite do pedido"):**
  - available limit and total from the order; available after the order
    (`availableLimitCents − totalCents`); usage bar;
  - with no available limit, "Sem limite disponível" and a full bar;
  - beside the items from 1024 px. Below that, the "Resumo do pedido" footer
    stays fixed with the available limit, the total, the available after the
    order (red when negative), and the usage bar.
- **Over the limit:** "Passou R$ X do limite disponível" and "Envio indisponível:
  o total passou do limite disponível." A credit-blocked order opens with them,
  and its first change shows it as a draft again.
- **Failed changes:**
  - the last saved order stays on screen, and the message appears also when
    another change is waiting;
  - network or server failure shows "Não foi possível salvar a alteração.
    Confira a conexão e tente de novo.";
  - 400 shows "A quantidade de uma linha vai até 9999.";
  - 409 shows the not-editable message;
  - 422 shows "O pedido não aceitou a alteração. Confira se o cliente e o
    produto continuam ativos e se o pedido tem menos de 50 itens.";
  - 401 returns to sign-in.
- **"Salvar rascunho e sair"** returns to the customer record, and the draft
  stays. With a change still waiting, the button reports busy and leaves after
  the answer; if that change fails, the seller stays with its message.
- **Customer name:** "Carregando cliente…" while it loads; if it cannot be read,
  the code with "Não foi possível carregar o nome do cliente.", and the order
  stays usable.
- **Leaving `/pedidos/novo` before the order opens** keeps the seller where
  they went.
- **The sum notice** can be dismissed ("Dispensar aviso").

## Impact

- **Routes:** `/pedidos/novo` changes from provisional to the real screen at the
  same address; `/pedidos/:id` is added. The record's Novo pedido link is
  unchanged.
- **API:** consumes existing backend routes (PR #13) without changes. The API
  container image must include PR #13.
- **Design system:** additive props only. Existing uses keep their behavior,
  covered by the existing component tests.
- **Security:** Bearer session through the shared client (backend ADR 0005). The portal
  never calls the ERP (RN-14), and authorization stays in the API (RN-08).
- **Risk:** a second change waits for the first answer (sequenced saves); the
  answer is local to the portal API.

## Validations executed

- `prettier --check` on every changed file: "All matched files use Prettier code
  style!". The full `pnpm format:check` reports CRLF in untouched files on this
  Windows checkout; CI on Linux is not affected.
- `pnpm typecheck` and `pnpm lint`: clean.
- `npx vitest run --maxWorkers=2`: 35 test files and 301 tests passed.
  - `pnpm verify` with the default workers passed in the final run (301 tests).
    In two earlier runs it timed out in `commercial-workspace.test.tsx` (CW-02,
    a dynamic import in the first test of another feature), which passed 3
    times alone and in the 2-worker run.
- `pnpm spec:validate` (`openspec validate --all --strict`): "Totals: 6 passed,
  0 failed". `pnpm skills:check`: passed.
- `pnpm test:coverage --maxWorkers=2`: passed, 97.63% statements and 96.02%
  branches.
  - Every `order-draft` file is fully covered.
  - `order-routes.tsx` is at 83.33%: only the `return null` while the session
    loads is not covered, as in the customer routes.
- `pnpm build`: passed.
- `pnpm test:e2e`: 28 passed, including `e2e/order-builder.spec.ts`:
  - 390, 768, and 1280 px with axe, no horizontal scroll, 44 px targets, and
    keyboard adding;
  - the fixed footer at 390 px, and Tab through the order never leaves a focused
    control behind it (this test first showed three "Remover" buttons covered);
  - the side box at 1280 px.
- Tests that passed at once because the code already existed were proven by
  mutation. Removing each "Tentar de novo" made its test fail on its assertion.
- Manual browser checks against the local API rebuilt from backend `main` (PR
  #13), signed in as a seller, on customer C0076.
  - **First pass (390 px, keyboard):**
    - Novo pedido from the record opened `/pedidos/1`;
    - Enter added a "cabo" result and kept the focus;
    - adding it again summed on one line;
    - quantity 2800 showed "Passou R$ 1,94 do limite disponível";
    - 0 was refused;
    - quantity 1 cleared the block;
    - the footer stayed at the bottom;
    - "Salvar rascunho e sair" returned to the record, and `/pedidos/1`
      resumed the items.
    - At 390, 768, and 1280 px: no horizontal scroll, no axe violation, 44 px
      targets, and the footer only below 1024 px.
  - **Review fixes:**
    - `/pedidos/abc` showed "Pedido não encontrado" with zero order requests;
    - a failing product search showed "Buscando produtos…" and then its
      failure message, with no axe violation;
    - two quick changes were sent one after the other.
  - **Bugs this check found, fixed spec-first and checked again:**
    - Enter right after replacing "cabo" with "disjuntor" now sends only the
      disjuntor;
    - Enter followed by Tab sends one `PATCH`;
    - typing 7 in one line while another line's answer arrived kept the 7. Both
      changes were sent in order, and the server ended with `P00006=6,
P00017=7`, as on screen.
  - **Review fix:** with the first change of P00006 aborted on the network after
    1 s and a change of P00017 queued behind it, the screen showed "Não foi
    possível salvar a alteração. Confira a conexão e tente de novo.", P00006
    back at its saved 1, and P00017 at 9, matching the server.
  - **Last review fixes:**
    - Enter pressed twice while a slow search answered sent one add;
    - the same product added twice while the first add was held ended with
      `P00001=2` and the sum notice;
    - going back to the saved quantity while a change waited ended with the
      saved quantity on screen and on the server;
    - with a 900 ms search, Enter on "alicate" followed by typing "disj" sent
      no add and kept "disj" in the field;
    - typing a new quantity and clicking "Salvar rascunho e sair" with the
      change held 1.2 s kept the seller on `/pedidos/1` with the button busy,
      then moved to `/clientes/C0076` with the quantity saved on the server.
  - **Timed 10-item order (KPI under 3 minutes):** keyboard only at 390 px, in a
    scripted run at a human pace: each code typed at 120 ms per key, then Enter,
    a quantity, and 0.8 s to read the line. All 10 items were saved in 18.6 s
    (`Itens do pedido (10/50)`, total R$ 14.670,80). It measures the screen and
    API response, not a person; a manual timing by the seller is still worth
    recording at homologation.
  - No active customer in the portfolio has a zero available limit, so "Sem
    limite disponível" is covered by the route test only.

- Design system review, 2026-12-03: Red `pnpm exec vitest run src/app/order-builder.test.tsx -t "credit restriction|8 px"` `Tests 2 failed | 57 skipped (59)`, both on the class assertion. Green `Tests 59 passed (59)`. `pnpm format:check` clean; `pnpm verify` `Tests 303 passed (303)`, `Totals: 6 passed, 0 failed (6 items)`; `pnpm test:coverage` `Tests 303 passed (303)`, `All files | 97.63 | 96.02 | 97.56 | 98.71` (a second run under load timed out in three unrelated tests of `auth-flow` and `router`); `pnpm build` exit 0; `pnpm test:e2e` `28 passed`. Checked against the real API at 390, 768, and 1280 px within and over the limit: no horizontal scrolling, no interactive target under 44 px, and the summary bar fixed below 1024 px only.

## Related artifacts

- Proposal: `openspec/changes/f05-order-builder/proposal.md`
- Spec: `openspec/changes/f05-order-builder/specs/order-draft/spec.md`
- Design: `openspec/changes/f05-order-builder/design.md`
- Tasks: `openspec/changes/f05-order-builder/tasks.md`
- Task: `docs/tasks/order-builder/task.md`
- ADR: Not applicable. Against the criteria in `docs/adr/README.md`:
  - **No durable boundary or contract decided here.** The order contract is the
    backend's (PR #13), and the screen is a new feature inside the existing
    architecture (ADR 0001).
  - **No dependency or provider added.**
  - **No new security, privacy, or compatibility invariant.** The session and
    authorization rules come from backend ADR 0005 and RN-08. The design system props
    are additive, and `DESIGN.md` records them as the design system requires.
  - **No recurring disagreement resolved.** The local choices (cache written by
    each change, sequenced saves, per-line resets, fixed footer below 1024 px)
    are reversible and recorded in `design.md`.
- Backend: PR #13 (`f05-order-draft`), PR #12 (`f06-credit-guard`).
- Rendered evidence (synthetic data, production build): [390 px within the
  limit](assets/f05-order-builder/order-390-within-limit.png), [390 px over the
  limit with the fixed footer](assets/f05-order-builder/order-390-over-limit.png),
  and [1280 px over the limit with the side
  box](assets/f05-order-builder/order-1280-over-limit.png).

## Usage

From a customer record, select Novo pedido, or open `/pedidos/<id>` to resume a
draft.

## Implementation notes

- PR #9 review (2026-12-02): the phone footer now carries the whole summary the
  scope asks for (it showed only the total and the limit), `/pedidos/0` is
  treated as not found, and the search keeps at most 100 characters. A manual
  10-item timing by a person is still to be recorded.

- The send button and its states come in the next task ("Envio do pedido na
  tela"). Decided on 2026-12-02: this task shows only the over-limit notice.
- The 422 message is generic because the backend uses 422 for three causes
  without a readable code (decided on 2026-12-02). A code from the backend would
  allow one message per cause.
- The browser checks left draft #1 for C0076, with 10 items, in the local
  database.
- The 300 ms search delay repeats the customer search's value. Sharing it would
  touch the `customer-lookup` feature, so it stays local for now.
