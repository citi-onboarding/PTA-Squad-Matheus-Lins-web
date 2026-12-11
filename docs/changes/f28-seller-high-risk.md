---
change_id: f28-seller-high-risk
date: 2026-12-09
status: in-progress
owners: [FlavioNorberto]
tags: [F28, US-028, RN-08, churn-risks]
related_adrs: []
openspec_change: openspec/changes/f28-seller-high-risk/
---

# High-risk customers on the seller's home screen

## Objective

Let the seller see, on signing in, the customers of their own portfolio at
high churn risk and the main reason for each, so the calls start with the
customers most likely to stop buying (F28, US-028, RN-08). Before this change
the seller only saw a customer's risk by opening its record (F27).

## Change made

- A "Seus clientes em risco alto" block in `src/features/churn-risks`
  (`seller-high-risk-block.tsx`), reusing F27's `GET /churn-risks` call, Zod
  schema, session-keyed query options, band badge, and date text. No backend
  change.
- Three chained band listings: `?band=HIGH` always; `?band=MEDIUM` only when
  `HIGH` is empty; `?band=LOW` only when `MEDIUM` is also empty. The API
  answers "no calculation" and "no high risk" with the same empty list, so a
  medium or low customer is the only proof that a calculation exists (decision
  of 2026-12-09).
- View helpers in `churn-risk-view.ts`: `HIGH_RISK_PREVIEW_SIZE` (5),
  `previewItems`, `expandLabel`, and `highRiskBlockState`, which reads the
  bands in order (the first that fails or is loading decides; high customers
  are listed; medium or low means "empty"; three empty bands mean "hidden").
- `CustomerSearchPage` (`customer-lookup`) gains an optional `highlights`
  slot between the "Clientes" title and the search form. `CustomerSearchRoute`
  in `src/app` fills it only for `user.role === "SELLER"`, so
  `customer-lookup` does not import `churn-risks`.
- "Ver todos (N)" / "Mostrar menos" is a native `button` with
  `aria-expanded` and the design-system secondary style
  (`buttonClassName("secondary")`), because the shared `Button` does not take
  `aria-expanded` and its API was left unchanged.
- Each item's first line is two columns: name and code wrap in the first,
  and the "Alto" badge sits in its own column at the end, aligned to the top
  (`grid-cols-[minmax(0,1fr)_auto]`). Added after the manual check, where a
  single wrapping row put the badge beside the code, below it, or alone on a
  line depending on the name's length.
- PR #23 follow-up: long customer codes wrap within the card. Expansion
  moves focus to the first newly revealed link so Tab reaches the remaining
  customers in order.
- Refactor: the record path `/clientes/:code` was built in four places
  (`churn-risks`, `customer-lookup` results, the `dashboard` overdue list, and
  `order-draft`'s own `customerRecordPath`). It is now one
  `customerRecordPath` in `src/shared/lib/customer-record-path.ts`, used by
  all four; `order-view.ts` no longer exports its copy.
- The shared MSW handlers answer `GET /churn-risks` with an empty list, so
  route tests that open `/clientes` as a seller and do not care about the
  block keep running under `onUnhandledRequest: "error"`.

## Resulting behavior

- A seller opening `/clientes` sees "Seus clientes em risco alto" above the
  customer search, also with a search term in the address.
- Each customer shows legal name, code, the "Alto" badge, the main reason, and
  "Calculado em dd/mm/aaaa" (Recife time), in the API's order (highest risk
  first); choosing it opens `/clientes/{code}`.
- The "Alto" badge keeps the same place in every item, at the end of the first
  line, whatever the length of the name, at 390, 768, and 1280 px.
- Only what the API returns is shown; the API restricts the listing to the
  seller's portfolio (RN-08).
- With more than 5 customers, the first 5 and "Ver todos (N)"; expanding shows
  all and "Mostrar menos", which collapses back to 5. With 5 or fewer, no
  control.
- With a calculation but no high-risk customer: "Nenhum cliente da sua
  carteira está em risco alto.".
- With no customer in any band (no calculation): no block.
- Nothing is shown while the listings load; the search moves down once the
  block arrives.
- When a listing fails or returns a response the schema rejects: "Não foi
  possível carregar os clientes em risco." with "Tentar de novo", which asks
  again only for the failed bands. The search keeps working.
- Managers and finance see no block on `/clientes` and the portal does not
  request the churn risks there.

## Impact

- **Routes and navigation:** no new route; `/clientes` gains the block for the
  seller. Menu and role access unchanged; the seller still cannot open
  `/clientes-em-risco`.
- **Components:** `CustomerSearchPage` has a new optional prop; existing
  callers are unaffected. `customer-results.tsx`, `overdue-customers.tsx`, and
  `order-editor.tsx` now import the shared `customerRecordPath`; their links
  are unchanged.
- **API:** consumes the existing `GET /churn-risks?band=` with `HIGH`,
  `MEDIUM`, and `LOW`. Up to three requests per visit for a seller without
  high-risk customers, cached per session. The F27 contact mutation
  invalidates the session's listings, so the block refreshes after "Marcar
  contato" in a record.
- **Security:** no new secret, origin, or environment value; the API remains
  the authority on the portfolio.
- **Compatibility and risk:** no breaking change. A calculation that scores
  no customer of the portfolio looks like no calculation and hides the block,
  which matches the task's rule. This change adds requirements to the
  `churn-risks` capability introduced by `f27-churn-risks`, which is not
  archived yet: archive F27 first.

## Validations executed

Every gate ran on the working tree of `feat/f28-seller-high-risk` (base
`main` at `709708b`) on 2026-12-09. The final gates below ran after the badge
fix.

- Red: `pnpm exec vitest run src/features/churn-risks/__tests__/seller-high-risk-view.test.ts src/app/seller-high-risk.test.tsx`
  → `Tests 29 failed | 6 passed (35)`; every failure on an assertion against
  the stubs (for example `Unable to find role="region" and name "Seus clientes
em risco alto"`, `expected 'hidden' to be 'list'`). The 6 passing were the
  absence guards (no control for 0, 1, 5; no block or request for manager and
  finance; three empty bands hidden).
- PM checkpoint on the Red tests (task 2.6): held before Green; the PM
  confirmed it on 2026-12-11.
- Green: the same command → `Tests 35 passed (35)`; `pnpm test` →
  `Test Files 63 passed (63)`, `Tests 738 passed (738)`; `pnpm typecheck` and
  `pnpm lint` clean.
- Refactor: F28 tests plus `customer-record-path.test.ts` →
  `Tests 37 passed (37)`; `pnpm test` → `Test Files 64 passed (64)`,
  `Tests 740 passed (740)`; typecheck and lint clean.
- Badge fix, Red: `pnpm exec playwright test e2e/seller-high-risk.spec.ts`
  → `3 failed`: at 390 px `badge top of item 0 … Received: 28`, at 768 px
  `badge top of item 2 … Received: 52`, at 1280 px
  `badge right edges … Received: 385.578125`.
- Badge fix, Green: the same command → `3 passed (37.7s)`; the F28 view and
  route tests → `Tests 35 passed (35)`. No refactor was needed.
- Final gates, after the badge fix:
  - `pnpm format:check`: `All matched files use Prettier code style!`
  - `pnpm verify` stopped inside Vitest with
    `JavaScript heap out of memory` in its workers: the machine had 0.7 GB of
    7.2 GB RAM free (Docker, the local backend, the browser, and the editor
    running). Its steps were then run one by one, with the Vitest workers
    limited to 2; the tests are the same, only the parallelism differs from
    CI: `pnpm typecheck` and `pnpm lint` clean;
    `pnpm exec vitest run --maxWorkers=2` → `Test Files 64 passed (64)`,
    `Tests 740 passed (740)`; `pnpm spec:validate` →
    `Totals: 17 passed, 0 failed (17 items)`; `pnpm skills:check` clean.
  - `pnpm exec vitest run --coverage --maxWorkers=2` (the `test:coverage`
    command with 2 workers) → `Tests 740 passed (740)`, all files 95.27 %
    statements, 92.3 % branches, 97.32 % functions, 96.34 % lines;
    `seller-high-risk-block.tsx` 19/19 lines and 20/20 branches,
    `churn-risk-view.ts` 39/39 and 40/40, `customer-record-path.ts` 1/1.
  - `pnpm build`: `✓ built in 3.26s`, with Vite's existing chunk-size
    warning.
  - `pnpm test:e2e`: `114 passed (4.8m)`, `2 skipped` (the
    `admin-backend.spec.ts` suite that needs `F01_REAL_BACKEND=1`). The three
    F28 tests at 390, 768, and 1280 px passed: no horizontal overflow, axe
    clean, badges aligned with 5 and 7 items, Tab through the five links to
    "Ver todos (7)", Enter expands to seven, Enter on a link opens the record.
  - `pnpm exec openspec validate f28-seller-high-risk --strict`:
    `Change 'f28-seller-high-risk' is valid`.
- Earlier full runs under the same load: the first coverage run had 8
  `Test timed out in 5000ms` failures in `admin.test.tsx` and
  `auth-flow.test.tsx` (a second run passed), and after the badge fix four
  `pnpm test` runs each timed out 1 to 4 different tests (admin, sign-in and
  sign-out, order tracking, truck transition). `main` run the same way had
  the same kind of timeout (`Tests 1 failed | 702 passed (703)`,
  `sends a SELLER to /clientes`, 150.92 s), so they came from the machine's
  load, not from this change. With 2 workers nothing timed out.
- Manual check (task 5.2), 2026-12-09: the portal (`pnpm dev`) against the
  local backend after `pnpm db:seed:churn` (`sample churn results in place:
208`), in Chrome with the iPhone 16 profile (393 px). It found the badge in
  different places, which led to the fix above; after the fix the person
  checking confirmed the block works. During the check the local Postgres
  container stopped with Docker Desktop and sign-in answered 500; restarting
  Docker fixed it, with no relation to this change.

### PR #23 follow-up on `review/f28-seller-high-risk`

- Red: `pnpm test:e2e e2e/seller-high-risk.spec.ts --retries=0` returned
  `4 failed`. The 40-character code caused 58 px of horizontal overflow at
  390 px. At 390, 768, and 1280 px the sixth link was inactive after Enter
  expanded the list.
- Green: the same command returned `4 passed (27.3s)`. The code stayed
  within the card, Enter focused the sixth link, Tab reached the seventh,
  and Enter opened its record. The keyboard test used only key presses.
- Refactor: reviewed the focus and layout changes and retained the Green
  implementation. The routing helper stays in place. ADR not applicable
  because the fixes are confined to this component and its keyboard flow.
- Consolidation:
  - Focused Vitest files (`seller-high-risk.test.tsx`,
    `seller-high-risk-view.test.ts`, and `customer-record-path.test.ts`):
    `Test Files 3 passed (3)`, `Tests 37 passed (37)`.
  - `pnpm format:check`: `All matched files use Prettier code style!`
  - `pnpm verify` with two Vitest workers: `Tests 740 passed (740)`,
    `Totals: 17 passed, 0 failed (17 items)`, and the skills check passed.
  - `pnpm exec openspec validate f28-seller-high-risk --strict`:
    `Change 'f28-seller-high-risk' is valid`.
  - `pnpm build`: `built in 1.38s`, with the existing chunk-size warning.
  - `pnpm test:coverage --maxWorkers=2`: `Tests 740 passed (740)`,
    95.72% lines and 92.60% branches.
  - `pnpm test:e2e --retries=0`: `115 passed (5.3m)`, including all four
    F28 cases, and `2 skipped` for the admin tests that require a real backend.

## Related artifacts

- Task: `docs/tasks/seller-high-risk/task.md`.
- Proposal: `openspec/changes/f28-seller-high-risk/proposal.md`.
- Specification: `openspec/changes/f28-seller-high-risk/specs/churn-risks/spec.md`.
- Design: `openspec/changes/f28-seller-high-risk/design.md`.
- Tasks: `openspec/changes/f28-seller-high-risk/tasks.md`.
- Previous change: `f27-churn-risks` (`docs/changes/f27-churn-risks.md`).
- ADR: Not applicable. The change adds a block to one screen with existing
  contracts and components; the decisions (chained band requests, expand in
  place, error notice, a shared record-path helper) are local and reversible,
  change no system boundary or data contract, add no dependency, and set no
  security, privacy, or compatibility invariant (`docs/adr/README.md`).

## Usage

Sign in as a seller; the portal opens `/clientes` with the block on top. With
the backend locally, `pnpm db:seed:churn` in the backend repository loads
sample risk data.

## Implementation notes

- The block cannot tell "no calculation" from a calculation that scored none
  of the portfolio's customers; both hide it. Telling them apart needs a
  calculation marker in the API, which was out of scope.
- `retry: false` comes from F27's query options, so a failure shows the
  notice at once instead of after automatic retries.
- On a loaded machine the full Vitest suite timed out or ran out of memory,
  and `main` did the same; limiting the workers (`--maxWorkers=2`) ran it
  clean. The seller sign-in test in `auth-flow.test.tsx` lands on `/clientes`,
  where the block adds up to three requests; if CI shows a timeout there, look
  at it first.
