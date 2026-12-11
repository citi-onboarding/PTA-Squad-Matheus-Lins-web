## Context

See proposal.md for the motivation and specs/churn-risks/spec.md for the
behavior. The portal today (after F27, #26):

- `src/features/churn-risks/` already has the `GET /churn-risks` call, its Zod
  schema, `churnRiskListQueryOptions` keyed by session and filters (no
  automatic retry), `bandView` for the "Alto" badge, and `calculatedText` for
  "Calculado em dd/mm/aaaa" in Recife time.
- `CustomerSearchPage` (`customer-lookup`) renders the "Clientes" title, the
  search form, and the results. `CustomerSearchRoute` in
  `src/app/routes/customer-routes.tsx` composes it with the session. The
  record page already takes slots (`orders`, `risk`) that the route fills,
  because a feature does not import another.
- `role-access.ts` does not let the seller open `/clientes-em-risco`.
- The backend answers `GET /churn-risks?band=HIGH` with `200 { items: [] }`
  both when the portfolio has no calculation and when no customer is at high
  risk; the contract has no calculation marker (backend
  `docs/tasks/churn-risks.md`).

## Goals / Non-Goals

**Goals:**

- Reuse the F27 feature end to end: endpoint, schema, query keys, view
  helpers, and design-system badge.
- Keep the block's loading and failure independent of the search.
- Tell "no calculation" from "no high risk" without any API change.

**Non-Goals:**

- No backend change and no new route in the portal.
- No sharing of the block with manager or finance, and no link to
  `/clientes-em-risco`.
- No contact action in the block.

## Decisions

1. **The block lives in `churn-risks`, composed by the route.** A new
   `SellerHighRiskBlock` in `src/features/churn-risks/components/` receives the
   session key. `CustomerSearchPage` gains an optional `highlights` slot
   (a React node) rendered between the title and the search form;
   `CustomerSearchRoute` fills it only when `user.role === "SELLER"`.
   Alternatives: importing the block from `customer-lookup` (breaks the
   feature boundary); a new route-level wrapper around the page (would put the
   block above the page title).
   The role check follows F27's `canRecordContact={user.role === "SELLER"}`
   rather than `role-access.ts`, which decides who opens pages, not blocks.

2. **Three chained band queries, only as far as needed.** The block uses
   `churnRiskListQueryOptions` with `{ band: "HIGH" }`; the `{ band: "MEDIUM" }`
   query is enabled only when `HIGH` succeeded empty, and `{ band: "LOW" }`
   only when `MEDIUM` also succeeded empty. Any item in `MEDIUM` or `LOW` means
   a calculation exists, so the empty message is shown; three empty lists hide
   the block. Keys already include the band, so each answer is cached apart,
   and the F27 contact mutation, which invalidates
   `["churn-risks", session, "list"]`, also refreshes the block.
   Alternatives (decided by the task owner on 2026-12-09): treating every empty
   list as "no high risk" (drops the "no calculation" rule); a calculation
   field in the API (out of scope: no API change); one request without a band
   (still misses a portfolio that is all `LOW`).

3. **Nothing while loading.** The block renders nothing until it knows which of
   its three states applies (list, empty message, hidden). A loading
   indicator could appear and then vanish for a portfolio with no
   calculation. Trade-off: the search moves down once the block arrives.

4. **One failure state.** If any needed band query fails (network, HTTP error,
   or a response the schema rejects), the block shows the design-system
   `Alert` "Não foi possível carregar os clientes em risco." and a secondary
   "Tentar de novo" button that refetches the failed queries. The search uses
   its own query, so it is unaffected. A 403 for a seller without a seller
   code is treated as any failure; the search answers that seller on its own.

5. **Five, then all, in place.** The first 5 items are shown; with more, a
   button reads "Ver todos (N)" or "Mostrar menos" and carries
   `aria-expanded`. Its state is local to the block and resets when the page
   is opened again. On expansion, focus moves to the first newly revealed
   link so Tab continues through the remaining customers. Opening
   `/clientes-em-risco` to the seller would change F27's access rule.

6. **A list of links, not a table.** Each customer is a list item whose link
   (name and code) opens `/clientes/{code}`, followed by the "Alto"
   `StatusBadge`, the main reason, and "Calculado em". A `ul` inside a `Card`
   with a titled `section` (`aria-labelledby`) wraps on narrow screens without
   a table-to-card switch, which five short rows do not need. The code can
   break within a continuous string to keep the list inside the viewport.
   The first line of each item has two columns: one for the name and code,
   and one for the badge, aligned to the top. The badge never moves
   with the name's length (manual check of 2026-12-09: a wrapping row put it
   beside the code, below it, or alone on a line).

7. **One shared record path.** The block needs `/clientes/:code`, which
   `customer-lookup`, `dashboard`, and `order-draft` each built on their own.
   A feature cannot import another, so the refactor moved `customerRecordPath`
   to `src/shared/lib/customer-record-path.ts` and the four features use it
   (decision of 2026-12-09, at Refactor). Alternative: a local copy in the
   block (a fifth duplicate).

No ADR: the decision is local to this screen, reversible, and adds no
cross-cutting pattern (docs/adr/README.md).

## Risks / Trade-offs

- [Up to three requests for a seller with no high risk] → they run only when
  the previous band is empty, are cached per session, and are small (one
  portfolio of a few dozen customers).
- [A calculation that scores no customer of the portfolio looks like no
  calculation] → the block hides, which the task accepts for "no
  calculation"; the backend scores every active customer.
- [Layout shift when the block arrives] → accepted over a loader that may
  vanish (decision 3).
- [Archive order] → `churn-risks` is introduced by `f27-churn-risks`, which is
  not archived yet; archive F27 before this change so the requirements are
  added to the published spec.
