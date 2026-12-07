---
change_id: f09-order-tracking
date: 2026-12-03
status: in-progress
owners: [thiagoac07]
tags: [F09, US-009, EP-04, RN-08, RN-12, RN-13, order-tracking]
related_adrs: []
openspec_change: openspec/changes/f09-order-tracking/
---

# Meus pedidos, the order detail, and the customer's portal orders

## Objective

Let a seller answer a customer about an order without calling anyone (F09,
US-009). The portal could build an order (F05) but had nowhere to see orders
afterwards: no list, no status, no history.

## Change made

- A new feature, `src/features/order-tracking`:
  - Zod schemas for the backend `f09-order-tracking` contracts;
  - three API functions (list, detail, history);
  - query options keyed by the session and every filter, with no automatic
    retry, because 403 and 404 are final, and stale at once: each screen shows
    the cached answer and asks again when it opens, because the order screen
    (F05) may have changed the order.
- Three screens:
  - Meus pedidos (`/pedidos`);
  - the order detail (`/pedidos/:id/detalhes`);
  - the "Pedidos deste cliente no portal" block.
- `OrderTable` owns the order columns: the list shows seven and the record
  block shows five (number, date, status, total, creator), picked by name. The
  block is the design-system `Card` inside a section named by its heading. `LoadError` is the one retryable failure
  of the feature.
- The filters live in the address. The text filter applies after a 300 ms
  pause or at once on Enter. Both filters replace the history entry instead of
  pushing a new one. A text read from the address is trimmed and cut to 100
  characters like a typed one, so a shared link never sends a text the API
  refuses. An unknown status in the address means "Todos".
- The customer record gains an optional `orders` slot. `src/app` fills it only
  for roles allowed on the new `orders` page, so the two features never import
  each other.
- A new `orders` page rule (seller and manager), a "Meus pedidos" menu entry,
  and the two routes are added.
- In the design system, documented in DESIGN.md:
  - `DataTable`: a table from 768 px, or from 1024 px with
    `tableFrom="lg"`, and labelled cards below;
  - `StatusTimeline`;
  - a native `Select`.
- Meus pedidos uses `tableFrom="xl"`: at 768 px its seven columns and the row
  action overflowed by 37 px, as the e2e found, and at 1024 px, beside the
  portal menu, by 34 px, as the responsive sweep of the F27 review found (fixed
  in the F27 pull request, with 1024 px added to the spec and the e2e).
- The "Ver pedido" link covers its row or card (`::after`), so a click anywhere
  on it opens the detail, the DESIGN.md "Responsive table/list" rule that came with
  `fix-customer-row-link`.
- Merged with `f07-order-submission`: a sent order now opens its detail with
  the "Pedido enviado ao ERP" toast, instead of the customer record, as US-007
  asks once the detail exists. On the order screen the `canEdit` check comes
  before the submission states, so a seller never sees "Tentar de novo" for a
  manager's order.
- The order screen (`/pedidos/:id`, F05) reads `canEdit` and opens read-only
  when it is false, with a link to the detail. The backend now lets a seller
  read a portfolio order created by someone else, so without this the editor
  would show controls that the API then refuses with 403.

## Resulting behavior

- Sellers and managers see "Meus pedidos" in the menu. Finance gets the
  access-denied page with no order request.
- The list shows number, customer and code, date, total in reais, status label,
  ERP number ("—" read as "sem número do ERP"), and creator, newest first.
- The list filters by customer text (trimmed, at most 100 characters) and by
  status ("Todos" and the five statuses). Both filters survive a reload.
- Empty states read "Você ainda não tem pedidos" or "Nenhum pedido encontrado
  para esses filtros". A failure offers "Tentar de novo".
- The detail shows customer, status, total, ERP number, source (Portal or PDF),
  creator, creation date and time, the items, and the history oldest first.
  Each history entry shows from → to (or "Criado como …"), the Recife date and
  time, who ("Sistema" when null), and the note.
- A history failure offers a retry while the summary and items stay visible.
- The detail shows "Você não tem acesso a este pedido" for 403 and "Pedido não
  encontrado" for 404. A non-numeric id shows "Pedido não encontrado" with no
  request. Other failures are retryable.
- "Continuar montando" (DRAFT, CREDIT_BLOCKED) and "Tentar de novo"
  (SUBMIT_ERROR) appear only when the API answers `canEdit: true`, and they open
  `/pedidos/:id`. Opened by address with `canEdit: false`, that screen reads
  "Você pode ver este pedido, mas só quem o criou ou a gerência pode
  alterá-lo." and shows no product search or quantity field.
- The customer record of sellers and managers lists that customer's portal
  orders with number, date, status, total, and creator, so an order the manager
  created for the seller's customer shows her as creator; or "Nenhum pedido deste cliente no portal". A failure stays inside the
  block, with a retry.

## Impact

- Routes and navigation: `/pedidos` and `/pedidos/:id/detalhes`, plus a menu
  entry for sellers and managers. `/pedidos/novo` is unchanged; `/pedidos/:id`
  opens read-only when the API answers `canEdit: false`.
- Components: `DataTable`, `StatusTimeline`, and `Select` are new and shared.
  The customer record gains an optional slot. Existing screens render as before.
- API: requires the backend change `f09-order-tracking`.
- Tests of other features: the F04 menu test and the role-access matrix now
  include "Meus pedidos" and `orders`.
- Risk: the list has no pagination. It inherits the backend's limits (see
  Implementation notes).

## Validations executed

- `pnpm verify` steps (typecheck, lint, test, spec validation, skills):
  typecheck and lint clean, `Test Files 39 passed (39)`,
  `Tests 361 passed (361)`, `openspec validate`
  `Totals: 7 passed, 0 failed (7 items)`, skills check clean. The tests ran
  with `--maxWorkers=2`: with the machine under heavy load, the default run
  timed out a different unrelated test each time (CW-02, the F01 sign-in).
- `pnpm test:coverage --maxWorkers=2`: `Tests 361 passed (361)`, all files
  97.59 % statements, 95.96 % branches, 97.78 % functions, 98.81 % lines.
- `pnpm build`: `✓ built`, with Vite's existing chunk-size warning.
- `pnpm test:e2e`: `34 passed`. The F09 tests check 390, 768, and 1280 px for
  horizontal overflow (page and record block), axe, 44 px targets, and the
  keyboard opening of the detail.
- `prettier --check` on the changed files: `All matched files use Prettier code
style!`
- `pnpm exec openspec validate f09-order-tracking --strict`:
  `Change 'f09-order-tracking' is valid`.
- Red: the API, view, and design-system tests and the 34 route tests failed on
  assertions against stubs. Tests that passed on their first run were proven by
  mutation: three in Red, and four mutations covering the three tests added in
  Refactor.
- Browser check against the local API in Docker, keyboard only, at 390, 768,
  and 1280 px:
  - overflow 0 on the list, the detail, and the record at every width;
  - status filter by arrow keys and text filter by Enter, both reflected in the
    address;
  - "Ver pedido" reached by Tab with a visible focus ring;
  - "Continuar montando" shown on the seller's draft;
  - no visible control under 44 px in the main area;
  - 0 console errors.

## Related artifacts

- Proposal: `openspec/changes/f09-order-tracking/proposal.md`
- Specification: `openspec/changes/f09-order-tracking/specs/order-tracking/spec.md`
- Design: `openspec/changes/f09-order-tracking/design.md`
- Tasks: `openspec/changes/f09-order-tracking/tasks.md`
- Task: `docs/tasks/order-tracking/task.md`
- Backend counterpart: `f09-order-tracking` in `PTA-Squad-Matheus-Lins-Backend`
- ADR: Not applicable. The change adds screens, routes, and design-system
  components inside the existing feature and layer rules. The record slot
  follows the existing rule that `src/app` composes features. It changes no
  durable boundary, adds no dependency, sets no new security or compatibility
  invariant, and settles no recurring disagreement.

## Usage

Sign in as a seller or manager and choose "Meus pedidos" in the menu, or open a
customer record and use "Ver pedido" in "Pedidos deste cliente no portal".
Filters can be shared as links, for example `/pedidos?status=CREDIT_BLOCKED`.

## Implementation notes

- The text filter repeats the typing-pause logic of the customer search. It was
  not moved to `src/shared` in this change, to keep the customer search
  untouched.
- No pagination and no accent folding ("Sao" does not find "São"), as in the
  backend. A manager lists only the orders she created (US-010 out of scope).
- Finance statuses (AWAITING_FINANCE, APPROVED, REJECTED) have no portal label
  yet and show their raw value. A status outside the contract still fails the
  response validation, as every external answer does.
