## Context

See `proposal.md` for the motivation and `specs/order-draft/spec.md` for the
behavior.

- The backend (PR #13) offers `POST /orders`, `GET /orders/:id`,
  `POST /orders/:id/items`, `PATCH` and `DELETE /orders/:id/items/:productCode`,
  and `GET /products?q=`. Every order route answers the whole `OrderDetail`:
  items, `totalCents`, `availableLimitCents`, `excessCents`, `status`, and
  `updatedAt`. It already sums a repeated product, refuses a 51st item (422),
  refuses a line above 9999 (400), and returns a CREDIT_BLOCKED order to DRAFT
  on its first change.
- `/pedidos/novo` is a provisional `rolePage` in `src/app/router.tsx`, limited
  to the roles of `new-order` (seller and manager).
- The shared `ApiClient` adds the Bearer session and ends the session on 401.
  `ApiError` carries the status and body.
- The design system has `Input`, `Button`, `Alert`, `Toast`, `Card`,
  `CreditProgress`, `ResponsiveTable`, and `MobileActionBar`. In `DESIGN.md` the
  mobile action bar holds "total and one principal action", "fixed/sticky only
  where specified". Today the component is not fixed.
- A feature must not import another feature, so `order-draft` cannot reuse
  `customer-lookup`'s customer API.

## Goals / Non-Goals

**Goals:**

- The order shown is always the last answer of the API. Only input validation
  and two values derived from that answer are computed locally: the available
  after the order (`availableLimitCents − totalCents`) and the usage share.
- Few requests per change, with no second `GET` after a change.
- Keyboard-first adding: type, Enter, keep typing (KPI under 3 minutes).

**Non-Goals:**

- Optimistic updates. The API answer is fast and is the source of truth for
  the totals.
- Offline editing or a retry queue.

## Decisions

### D1. A new feature `src/features/order-draft`

The feature holds:

- `api/`: `createOrder`, `getOrder`, `addOrderItem`, `changeOrderItem`,
  `removeOrderItem`, `searchProducts`, and `getOrderCustomer`;
- `types/`: Zod schemas for `OrderDetail`, `CatalogProduct`, and the customer
  summary;
- `queries/`: query options and the mutation hook;
- `components/`: the screen.

`getOrderCustomer` reads `GET /customers/:code` with a minimal schema (code and
legal name) for the title.

- Alternative: import `customer-lookup`. Rejected because `AGENTS.md` forbids
  importing another feature.
- Alternative: promote the customer API to `src/shared`. Rejected for now,
  because it is a refactor of another feature for one field.

### D2. Routes: `/pedidos/novo` resolves, `/pedidos/:id` edits

The provisional `rolePage("pedidos/novo")` becomes `NewOrderRoute`, under the
same `RequireRole page="new-order"`. With `?cliente=`, it runs `createOrder`
once. It stores the answer in the order's cache entry and navigates to
`/pedidos/<id>` with `replace`, so Back returns to the record and not to a page
that posts again. A repeated POST is harmless, because the API returns the same
open order. The move to the order runs in the `mutate` call's own `onSuccess`,
which does not run after the page unmounts, so a seller who left is not pulled
back. The open and the search orchestration live in hooks under `queries/`
(`useOpenOrder` in `queries/`, `useProductSearch` in `hooks/`); components only render (`AGENTS.md`). A new route `pedidos/:id` under the same role renders the screen
from `getOrder`. An id that is not a whole number shows "Pedido não encontrado"
without a request.

### D3. One cache entry per order, written by every change

The query key is `["orders", sessionKey, id]` (RN-08). Add, change, and remove
are mutations. On success each one calls `setQueryData` with the answered order,
so the items, counter, totals, status, and save time re-render from one source.
On failure the cache keeps the last saved order, and the screen shows the
mapped message (see the spec). The repeated-product message is chosen before
the request, by checking whether the product is already a line. It is shown
only after the API confirms the sum.

The mutations of one order share a TanStack Query mutation `scope`
(`order-<id>`), so they run one after another in the order they were made. A
later answer can never be overwritten by an earlier one that arrived late.

With a queue, one mutation observer follows only the latest change, so its
`error` cannot explain an earlier one that failed. The error message and the
repeated-product notice are therefore set in each change's own `onError` and
`onSuccess`, and a new change clears them.

- Alternative: drop answers older than the newest request. Rejected because the
  server would still apply both changes, and the screen could skip the state in
  between without knowing it failed.

A 422 shows one message for its three causes (a 51st item, an inactive
product, an inactive customer). The API's `detail` is free text, mostly in
English, with no code the portal can rely on. Decided with the task owner on
2026-12-02.

### D3b. Data hook and screen hook

`queries/useOrderChanges` only sends the changes (one queue per order) and writes
each answer into the cache; it reports each outcome through callbacks and
exposes how many changes are waiting. `hooks/useOrderEditing` keeps the screen
state on top of it: the messages, the per-line failures, and the adds waiting.
The rules it applies are pure functions in `lib/order-view.ts` (the RN-06
refusal and the sum notice). "Salvar rascunho e sair" asks to leave and the
screen moves only when no change is waiting and the last one did not fail.

### D3c. Offline fails at once

TanStack Query pauses requests while the browser reports it is offline
(`networkMode: "online"`). The order queries and mutations use
`networkMode: "always"`, so an offline change fails at once with the network
message instead of waiting silently, and leaving never waits for a paused
change. The search and the open behave the same.

### D4. Quantity input keeps a local text until it is committed

Each line keeps the typed text locally and commits on blur or Enter. Only a
whole number from 1 to 9999 is sent. Another value shows "Use um número inteiro
de 1 a 9999" and sends nothing.

The text resets to the saved quantity only for the line's own events: when its
saved quantity changes, or when its own change fails. An answer for another line
never touches it, so typing in one line survives the save of another. The line
remembers the quantity it sent and does not send it again while waiting, so
Enter followed by blur sends one change. A new value is compared with that last
value asked for, not with the saved one, so going back to the saved quantity
while a change waits is still sent. The hook also counts the adds waiting in the
queue per product, so a second add of the same product shows the sum notice. New
products still in the queue also count toward the 50 items.

- Rejected (the first version): resetting every line after any finished change.
  The browser check showed it erased a quantity being typed in another line, and
  that change was lost.

### D5. Product search after a pause, Enter adds the first result

The search follows the customer search: the term is sent after a short pause,
with the query key `["products", sessionKey, term]`. Enter adds the first
result shown with quantity 1. After an add, the field clears and keeps the
focus. With 50 items, the add is refused locally (RN-06) before any request.
While a search runs the screen says so, and a failed search shows its message;
neither affects the saved order.

Results are shown only when they belong to the text typed now, so the list
never shows an earlier term during the pause. Enter before those results arrive
sends the typed term at once (skipping the pause) and adds its first result when
the answer arrives; with no result it shows "Nenhum produto ativo encontrado."
While that Enter waits, more Enter presses are ignored. If the text changes before its
results arrive, that Enter is dropped, so typing goes on without losing a
character. It is also dropped when the screen closes, so leaving never adds
a product the seller did not see.

### D6. Layout: side box from 1024 px, fixed footer below

From 1024 px the limit box sits in a right column next to the items, as on the
customer record. Below 1024 px the full box follows the items, and a fixed
footer carries the task's whole summary ("barra fixa no rodapé com limite
disponível, total e disponível após o pedido, com barra de uso"): the available
limit, the total, the available after the order (in the error color when
negative), and a thin usage bar, so the block stays visible while the seller
edits lines further down. The first version showed only the total and the limit;
the PR #9 review pointed out the gap against the scope.

`MobileActionBar` gains a `fixed` option: fixed at the bottom, with the safe
area, hidden from 1024 px. The page reserves bottom padding so the footer never
covers content or focus. The fixed bar also sets the page's `scroll-padding-bottom` to its
height while it is shown, so a focused field is scrolled above it. `DESIGN.md` records where the bar is fixed (the new
order screen).

- Alternative: a new footer component. Rejected because `DESIGN.md` already
  defines the mobile action bar for "total and one principal action".

### D7. Time and money formatting

A shared `formatRecifeTime` (HH:MM in America/Recife) joins
`formatRecifeDateTime` in `src/shared/lib/format-recife.ts`. Dates are parsed
with `parseAbsolute`. Money uses the shared `reais`.

## Risks / Trade-offs

- [Each change waits for the API before the totals move] → the answer is local
  to the portal API with no ERP call. The quantity field shows the typed text
  meanwhile.
- [Fast typing in two lines sends overlapping changes] → the changes of one
  order run in sequence (D3), so the last answer is the server's latest state.
  The cost is that a second change waits for the first answer.
- [The customer title needs one extra request] → it is cached per session and
  customer, and the screen works while it loads.

## Migration Plan

No data migration. The provisional page is replaced, and the same address keeps
working. Rollback is reverting the PR.
