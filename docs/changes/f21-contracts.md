---
change_id: f21-contracts
date: 2026-12-04
status: in-progress
owners: [thiagoac07]
tags: [F21, US-021, EP-09, RN-08, RN-11, contracts]
related_adrs: []
openspec_change: openspec/changes/f21-contracts/
---

# Contracts page with the notice state, for the manager

## Objective

The manager had no place in the portal to see the supply contracts and their
notice deadlines, so 2 of the 6 contracts passed their deadline unnoticed (PRD
4.1). `/contratos` was a placeholder. This change shows every stored contract
with its notice state, closest deadline first (F21, US-021, EP-09).

## Change made

- New feature `src/features/contracts/`:
  - `types/contract.ts`: Zod schema of `GET /contracts` (backend change
    `f21-contracts`), with calendar dates validated as `YYYY-MM-DD`, and
    `isContractStatus`.
  - `api/list-contracts.ts`: calls the API through the injected `ApiClient`,
    sending `status` and `customerCode` only when chosen.
  - `queries/contract-queries.ts`: query options keyed by
    `["contracts", sessionKey, status, customerCode]`, no automatic retry.
  - `lib/contract-view.ts`: calendar date as `dd/mm/aaaa` by rearranging the
    string (no `Date`), state labels and tones, and the customer filter options.
  - `components/contract-records.tsx`: a table from 768 px, labelled cards below.
  - `components/contracts-page.tsx`: filters, loading, empty, error with retry,
    and the access message on an API 403.
- `src/app/routes/contract-routes.tsx` reads and writes the filters in the
  address (`?situacao=`, `?cliente=`); `src/app/router.tsx` replaces the
  `/contratos` placeholder, still behind `RequireRole page="contracts"`.
- Design system: the filters reuse the shared `Select` that F09 added to
  `workspace-controls.tsx` (this change only exports its `SelectOption` type);
  `LoadingIndicator` gains an optional `label`; the Midnight Radiance 2
  `DESIGN.md` gains the four contract states in the status mapping.
- Tests: the default MSW handlers answer `GET /contracts`, and the F01 test that
  opened `/contratos` now checks the contracts page instead of "Em construção".

## Resulting behavior

- A manager on `/contratos` sees every contract in the API order, each with the
  customer's legal name and code, the number, the end date, the notice
  deadline, and the state.
- States show as labels: "Em dia" (success), "Avisar até dd/mm/aaaa" (warning),
  "Prazo de aviso vencido" (error), "Vencido" (neutral). The portal shows the
  API's state and never recalculates it.
- Dates show as `dd/mm/aaaa` exactly as sent: 2026-12-15 is 15/12/2026 in any
  timezone.
- With the 6 sample contracts, the page shows CF-2025-011 and CF-2025-014
  "Vencido", CF-2025-019 "Prazo de aviso vencido", CF-2026-002 "Avisar até
  15/12/2026", CF-2026-005 "Avisar até 30/12/2026", and CF-2025-016 "Em dia", in
  that order.
- The "Situação" and "Cliente" filters ask the API for the matching contracts
  and stay in the address after a reload; an unknown state in the address means
  all. The customer list holds the customers with a contract, by legal name.
- At 390 px each contract is a card with labelled fields and no horizontal
  scrolling; from 768 px it is a table with column headers.
- An answer that does not match the contracts contract is treated as a failure.
- The page says "Carregando contratos…" while loading, "Nenhum contrato salvo"
  with no contract, "Nenhum contrato com esses filtros" when filters match
  nothing (filters stay usable), and "Não foi possível carregar os contratos."
  with "Tentar de novo" on failure.
- A seller, finance, or admin user sees "Você não tem acesso a esta página" and
  no contracts request is made; an API 403 shows the same message.

## Impact

- Routes: `/contratos` now renders the contracts page instead of the
  placeholder; access is unchanged (manager only, RN-08).
- API: consumes `GET /contracts` from the backend change `f21-contracts`, which
  must be deployed with this change.
- Design system: `LoadingIndicator` keeps "Carregando…" by default.
  `DESIGN.md` (Midnight Radiance 2, merged in #13) gains the four contract
  status rows; its `Select` contract already existed.
- No new dependency or environment variable.

## Validations executed

- Red: `pnpm exec vitest run src/features/contracts src/shared/components/__tests__/select.test.tsx src/app/contracts.test.tsx`:
  `Tests 27 failed | 1 passed (28)`; view tests failed on "Not implemented",
  page tests on missing elements. The one passing test (a seller is refused
  without a request) covers the existing `RequireRole` and guards it through the
  route change. `pnpm exec playwright test e2e/contracts.spec.ts`: `2 failed`.
- Green and Refactor: the same files `Tests 28 passed (28)`;
  `e2e/contracts.spec.ts` `2 passed`.
- Review follow-up: a test for an answer outside the contract (Zod at the
  feature boundary) passed on its first run and was proven by mutation —
  accepting any body in `list-contracts.ts` made it fail; the e2e gained 768 px,
  where the table replaces the cards (`3 passed`).
- `prettier --check --ignore-unknown` on the changed files: `All matched files
use Prettier code style!`
- `pnpm typecheck`, `pnpm lint`, `pnpm test --maxWorkers=2`
  (`Test Files 38 passed (38)`, `Tests 332 passed (332)`), `pnpm spec:validate`
  (`Totals: 8 passed, 0 failed (8 items)`), and `pnpm skills:check` (7 skills
  mirrored), run as the steps of `pnpm verify`.
- `pnpm exec openspec validate f21-contracts --strict`: `Change 'f21-contracts'
is valid`.
- `pnpm test:coverage --maxWorkers=2`: `Tests 331 passed (331)`; all files
  97.7 % statements, 95.82 % branches, 97.8 % functions, 98.82 % lines;
  `contracts-page.tsx` 100 % statements and 91.66 % branches.
- `pnpm build`: `tsc --noEmit` and `vite build` (`built in 1.56s`).
- `pnpm test:e2e`: `32 passed`, including `e2e/contracts.spec.ts` at 390 px,
  768 px, and 1280 px with axe (WCAG 2.1 AA) and no violations.
- Browser check against the local backend of change `f21-contracts` (throwaway
  PostgreSQL, fictional customers, the 6 sample contracts created through
  `POST /contracts`): at 390 px and 1280 px the 6 contracts showed in the
  answer-key order and states; horizontal overflow 0, also at 200 % text size
  on 390 px; axe found no violations; with the keyboard only, Tab reached
  "Situação", Enter and arrows chose "Vencido" (`?situacao=EXPIRED`, 2
  contracts), the customer filter gave "Nenhum contrato com esses filtros", and
  a reload kept both filters; a seller saw "Você não tem acesso a esta página".

## Related artifacts

- Task: `docs/tasks/contracts/task.md`.
- Proposal: `openspec/changes/f21-contracts/proposal.md`.
- Specification: `openspec/changes/f21-contracts/specs/contracts/spec.md`.
- Design: `openspec/changes/f21-contracts/design.md`.
- Tasks: `openspec/changes/f21-contracts/tasks.md`.
- Backend: change `f21-contracts` in `PTA-Squad-Matheus-Lins-Backend` (the API).
- ADR: Not applicable. The change adds one feature and one route page inside
  the existing structure, and extends the design system (ADR 0003) with four
  status rows; it adds no dependency or provider,
  changes no boundary or data contract of the portal, and sets no new
  security or compatibility invariant (access reuses `RequireRole`, RN-08).
  Its choices (filters in the address, the customer list from the unfiltered
  query, calendar dates without `Date`, the state tones) are local, reversible,
  and recorded in `design.md` D1–D7.

## Usage

Sign in as the manager and open Contratos in the menu (`/contratos`). Filters
can be linked directly, for example `/contratos?situacao=NOTICE_DUE` or
`/contratos?situacao=EXPIRED&cliente=CLI-SOBRAL`.

## Implementation notes

- Calendar dates are not passed to `parseWallClock` or `parseAbsolute`: those
  read date-times, and a `YYYY-MM-DD` date has no time or zone. The schema
  validates the format and the view only rearranges it (design D4).
- With a filter active the page makes a second, unfiltered request for the
  customer options; TanStack Query caches it for the session.
- The keyboard behavior of the filters is the browser's native select: typing a
  first letter, Enter or Alt+Down then arrows and Enter.
