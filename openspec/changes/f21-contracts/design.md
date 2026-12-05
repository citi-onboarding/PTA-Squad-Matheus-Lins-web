## Context

See `proposal.md` for the motivation and `specs/contracts/spec.md` for the
behavior.

- `/contratos` is already a manager-only route (`RequireRole page="contracts"`)
  that renders `UnderConstructionPage`; the menu already lists Contratos for the
  manager.
- Features call the API through an injected `ApiClient` and TanStack Query
  options keyed by the session token (see `features/order-draft`).
- The design system (`DESIGN.md`, Midnight Radiance alpha, ADR 0001) offers
  `ResponsiveTable`-style records, `StatusBadge` with semantic tones, `Alert`,
  `Button`, `Input`, and `LoadingIndicator`. It has no select control and no
  contract rows in the status mapping.
- `GET /contracts` answers `{ items }` with calendar dates as `YYYY-MM-DD`
  (backend change `f21-contracts`).

## Goals / Non-Goals

**Goals:**

- One screen that reads `GET /contracts` and shows the API's order and state.
- Filters that survive a reload and never leak data across sessions.

**Non-Goals:**

- No state calculation in the browser.
- No create, edit, or detail screen.

## Decisions

### D1. A `contracts` feature on the existing route

`src/features/contracts/` holds `api/list-contracts.ts`, `types/contract.ts`
(Zod schema), `queries/contract-queries.ts`, `lib/contract-view.ts` (labels and
tones), and `components/contracts-page.tsx`. `src/app/router.tsx` replaces the
`rolePage("contratos", ...)` placeholder with
`<RequireRole page="contracts"><ContractsRoute /></RequireRole>`, so the access
rule and its message do not change and other roles make no request.

### D2. Filters in the address, sent to the API

The state and customer filters live in the search params (`?situacao=` with the
API state code, `?cliente=` with the customer code). The query key is
`["contracts", sessionKey, status, customerCode]`; the API filters. Invalid
param values are treated as "all".

- Alternative: filter the full list in the browser. Rejected: the backend
  already filters, and the spec asks the screen to request the matching
  contracts; it also keeps one source of the rule.

### D3. Customer options from the unfiltered list

The customer filter lists the customers that have a contract, taken from the
unfiltered query `["contracts", sessionKey, undefined, undefined]` (the same
request the page makes with no filter), sorted by legal name. With a filter
active the page makes that second request once; TanStack Query caches it.

- Alternative: the customers search API. Rejected: it lists every customer of
  the portfolio, most without a contract, and it is another feature's endpoint.

### D4. Calendar dates formatted without `Date`

A `YYYY-MM-DD` string is validated by the schema and shown by rearranging its
parts into `dd/mm/aaaa`. It never passes through `new Date`, so no timezone can
move 2026-12-15 to 2026-12-14. `parseWallClock`/`parseAbsolute` are for
date-times and do not apply.

### D5. State tones in the design system

The status mapping gains the contract rows:

| State            | Label                  | Tone    |
| ---------------- | ---------------------- | ------- |
| `ON_TIME`        | Em dia                 | success |
| `NOTICE_DUE`     | Avisar até dd/mm/aaaa  | warning |
| `NOTICE_OVERDUE` | Prazo de aviso vencido | error   |
| `EXPIRED`        | Vencido                | neutral |

`NOTICE_OVERDUE` is the urgent case (the deadline passed while the contract
still runs), so it takes the error tone; `EXPIRED` is closed history, so it is
neutral. The label always carries the meaning, never the color alone.

- Alternative: `EXPIRED` as error. Rejected: it would compete with the case that
  still needs a decision.

### D6. A `Select` control added to the design system

The filters need a native `<select>` with a visible label. `Select` joins
`workspace-controls.tsx` with the `Input` styles (8 px radius, control border,
focus ring, 44 px height) and is documented in the `DESIGN.md` component
catalogue in this PR, as the task requires for missing components.

- Alternative: a custom listbox. Rejected: a native select is accessible by
  default and needs no dependency.

### D7. Table on wide screens, labelled cards at 390 px

A semantic table (customer, number, end date, notice deadline, state) from
768 px and labelled cards below, following the "Responsive table/list" pattern.
Rows are not links: there is no detail page.

### ADR evaluation

Deferred to `citi-close-change`. The decisions are local to the feature and
reversible; the `Select` and the status rows extend the existing design system.

## Risks / Trade-offs

- [`DESIGN.md` is replaced by the open design-system v2 PR (#13)] → the new
  status rows and `Select` entry may conflict when both merge; the manager
  resolves it, and the PR states it.
- [Two requests when a filter is active] → small payloads, cached; acceptable.
- [The answer-key states depend on today] → the web tests use the API's answer
  as fixtures, so they do not depend on the clock.
