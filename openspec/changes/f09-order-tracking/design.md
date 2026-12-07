## Context

See proposal.md for the motivation and specs/order-tracking/spec.md for the
behavior. This branch builds on web PR #9 (F05), which adds the order screen at
`/pedidos/:id`, the `order-draft` feature, and the `new-order` page rule. The
design system lives in `src/shared/components` (`workspace-controls.tsx`,
`workspace-records.tsx`) and DESIGN.md; its `ResponsiveTable` and `Timeline`
are fixture-shaped (`{ name, cents }`, `{ label, timestamp }`) and cannot carry
order columns or history details. Features must not import other features;
routing and composition live in `src/app`.

## Goals / Non-Goals

**Goals:**

- One feature, `src/features/order-tracking/`, owning the list, the detail, and
  the record block, with its API functions, Zod schemas, and query options.
- Authorization stays in the API: the screens read `canEdit` and never derive
  permissions from the role or the creator.
- Reuse the design system; grow it only where it cannot express the order data.

**Non-Goals:**

- No change to the order builder, the F05 query cache, or the customer-lookup
  data flow.
- No pagination, sorting controls, or ERP sync time on these screens: orders
  are portal data, not ERP reads, so the US-002 sync line does not apply.

## Decisions

1. **New feature `order-tracking`.** Its own `api/` (`list-orders`,
   `get-order-detail`, `get-order-history`), `types/` (Zod schemas mirroring the
   backend `f09-order-tracking` contract), `queries/`, `lib/` (status labels and
   tones, view mapping), and `components/`. _Alternative:_ extend
   `order-draft` — rejected: tracking reads a different contract and serves other
   roles' reads, and mixing them would couple F09 to F05's editing cache.

2. **The record block is composed in `src/app`.** `CustomerRecordPage` gains an
   optional `orders` slot (a `ReactNode`) rendered after the record sections;
   `CustomerRecordRoute` passes `<CustomerOrders>` only when the role may open
   Meus pedidos. _Alternative:_ import the block inside `customer-lookup` —
   rejected by the feature-isolation rule. The slot keeps the record's own
   states untouched, so a failing orders request cannot hide the record.

3. **New page rule `orders` for SELLER and MANAGER.** It drives the menu entry,
   `/pedidos`, `/pedidos/:id/detalhes`, and the record block. It mirrors the
   backend listing roles (finance and admin get 403 there).

4. **Filters live in the URL.** `/pedidos?q=&status=`; the text filter replaces
   the history entry while typing (as the customer search does) and is debounced
   before the request; an unknown `status` in the address is treated as "Todos".
   The query key is `["order-tracking", sessionKey, "list", { q, status,
customerCode }]`, so every input that changes the response is in the key.

5. **Detail address `/pedidos/:id/detalhes`.** `/pedidos/:id` already is the F05
   editor; the shortcuts link to it. _Alternative:_ move the editor to
   `/pedidos/:id/editar` — rejected: it rewrites PR #9's routes and tests while
   that PR is in review.

6. **Detail and history are two queries.** They map to two endpoints with
   different failure meanings; the page shows the detail as soon as it loads and
   the history block keeps its own loading and error states. A 403 or 404 on the
   detail is final (no retry), as in F05.

7. **Design-system growth.** Add `DataTable` (generic columns: header, cell,
   numeric alignment; a semantic table from 768 px, labelled cards below, every
   field and action kept; Meus pedidos shows the table only from 1280 px,
   because its seven columns and the action do not fit beside the portal menu
   at 1024 px) and `StatusTimeline` (entries with a title, a
   timestamp, an actor, and an optional note; oldest first; text, never dot
   color alone) to `workspace-records.tsx`, documented in DESIGN.md's component
   table. The fixture-shaped `ResponsiveTable` and `Timeline` stay as they are
   for the F04 catalogue. _Alternative:_ change their props — rejected: it
   would break the approved F04 catalogue and its tests.

8. **Status labels from DESIGN.md.** A `Record<OrderStatus, { label, tone }>`
   for the five F09 statuses; the three finance statuses the schema also
   accepts fall back to a neutral label with the raw value, so a newer backend
   never breaks the list.

## Risks / Trade-offs

- [PR #9 changes before merge] → this branch rebases on it; the only coupling is
  the `/pedidos/:id` link and the `new-order` rule.
- [Backend `f09-order-tracking` not deployed when this merges] → the list shows
  its failure state; the PR description records the dependency, and both PRs
  link each other.
- [PR #8 also changes the customer record] → the slot is one prop and one render
  line; a rebase conflict, if any, is trivial.
- [A manager sees only the orders she created] → follows the backend's
  provisional decision of 2026-12-03; US-010 will widen it.
- [Two new shared components] → documented in DESIGN.md and covered by component
  tests; no new dependency.
