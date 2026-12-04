---
change_id: f03-customer-refresh
date: 2026-12-02
status: in-progress
owners: [thiagoac07]
tags: [F03, US-003, RN-01, RN-08, RN-15, customer-lookup]
related_adrs: []
openspec_change: openspec/changes/f03-customer-refresh/
---

# Refresh the customer record from the ERP

## Objective

Let the seller confirm a customer's available limit with the ERP before closing
an order, without waiting for the hourly synchronization, and always show how
old the record data is (F03, US-003).

## Change made

- The customer detail contract requires `lastUpdatedAt`; the new
  `refreshCustomer` posts to `POST /customers/:code/refresh` through the shared
  API client and validates the answer with the same schema.
- `useCustomerRefresh` (in `queries/customer-queries.ts`) runs the refresh as a
  TanStack Query mutation. On success it writes the answer into the record's
  cache entry, so the record re-renders with no second `GET`. On 403 or 404 it
  removes the cache entry.
- The record page renders the data time and the Atualizar button
  (`RecordFreshness`), and a warning `Alert` after a failed refresh. The time in
  that warning, from `refreshFailureTime`, is always the `lastUpdatedAt` of the
  data on screen. The first version showed the time of the 503 problem body,
  which could be newer than the cached values beside it (review of PR #8); that
  reading and its schema were removed.
- The page is split so the record (with its query) unmounts before a final 403
  or 404 message is shown; otherwise the removed query would be fetched again.

## Resulting behavior

- The record shows "Dados de [data] às [hora]" (America/Recife) from
  `lastUpdatedAt`.
- Atualizar sends one refresh; while it runs the button stays named "Atualizar",
  reports busy, and ignores more clicks.
- Success: the status, details, and credit box show the refreshed data and the
  time reads "Atualizado em [data] às [hora]". That label stays for the rest of
  the visit, also while a later refresh runs or after it fails.
- 503 (ERP unavailable or its usage limit reached, RN-15) and any other failure
  except 401, 403, and 404: the record stays and the status "Não foi possível
  atualizar agora. Mostrando dados de [data e hora]" uses the time of the data on
  screen, also when the problem body carries another time.
- 403 or 404: the record is replaced by "Você não tem acesso a este cliente" or
  "Cliente não encontrado", and no record data stays cached (RN-08).
- 401: the existing session rule returns to sign-in, with no failure message.

## Impact

- **API contract:** requires backend PR #14 (`lastUpdatedAt` on
  `GET /customers/:code` and the refresh route). With an older API the record
  fails validation and shows "Não foi possível carregar o cliente", so the
  portal must be released after that PR.
- **Security:** the request uses the Bearer session of the shared client; the
  portal never calls the ERP (RN-14).
- **Other screens:** none; the search results are not refreshed.

## Validations executed

Review fixes (time of the data after a failed refresh):

- Red: `vitest run src/app/customer-portal.test.tsx -t "RN-15"` → `1 failed`:
  `Unable to find an element with the text: Não foi possível atualizar agora.
Mostrando dados de 30/11/2026 às 14:00` (the 503 time 01/12 was shown).
- Green and Refactor: `vitest run src/app/customer-portal.test.tsx
src/features/customer-lookup` → `Tests 68 passed (68)`.
- Gates: typecheck and lint clean; `vitest run --maxWorkers=2 --coverage` →
  `Tests 223 passed (223)`, 97.46% statements, 95.92% branches;
  `pnpm build` passed; `pnpm test:e2e` → `25 passed`; Prettier check on the
  changed files passed; `openspec validate` → `Totals: 6 passed, 0 failed`.

First delivery:

- `pnpm verify` (typecheck, lint, tests): 223 tests passed.
- `pnpm test:coverage`: passed, 97.49% statements, 95.98% branches. On this
  machine it was run with `--maxWorkers=2` because the default worker count
  timed out under load.
- `pnpm build`: passed.
- `pnpm test:e2e`: 25 passed, including the refreshable record at 390, 768, and
  1280 px with axe and keyboard activation.
- `pnpm format:check` on the changed files: passed.
- `openspec validate f03-customer-refresh --strict`: valid.
- Manual browser check against the local API on the backend PR #14 branch and
  the real ERP, signed in as a seller: at 390, 768, and 1280 px the button is
  44 px tall, there is no horizontal scroll, axe finds no violation, and
  Atualizar from the keyboard answered 200 and showed "Atualizado em".
- Manual failure check at 390 px in the same setup: with the backend pointed at
  an unreachable ERP, the refresh answered a real 503 with `lastUpdatedAt` and
  the record stayed with "Não foi possível atualizar agora. Mostrando dados de
  02/12/2026 às 17:05" announced as a status; with only the refresh request
  intercepted, 500 showed the same message, 403 and 404 replaced the record with
  their messages, and 401 returned to sign-in. Axe found no violation and there
  was no horizontal scroll in any case.

## Related artifacts

- Proposal: `openspec/changes/f03-customer-refresh/proposal.md`
- Spec: `openspec/changes/f03-customer-refresh/specs/customer-lookup/spec.md`
- Design: `openspec/changes/f03-customer-refresh/design.md`
- Tasks: `openspec/changes/f03-customer-refresh/tasks.md`
- Task: `docs/tasks/customer-refresh/task.md`
- ADR: Not applicable. Against the criteria in `docs/adr/README.md`: no
  durable system boundary moves (the record stays in the `customer-lookup`
  feature, through the existing API client); the data contract change
  (`lastUpdatedAt`, the refresh route) is decided and owned by the backend
  (PR #14), and the portal only consumes it; no dependency or provider is added;
  no new security, privacy, or compatibility invariant is set (RN-08 and ADR 0005
  already govern the cache removal and the 401); and no recurring disagreement
  is resolved. Reverting this PR undoes it.
- Backend: PR #14, change `f03-customer-refresh`.
- Rendered evidence (synthetic data, final implementation): [record at 390 px before the refresh](assets/f03-customer-refresh/record-390-before.png), [record at 1280 px after the refresh](assets/f03-customer-refresh/record-1280-after.png), and [ERP unavailable at 390 px](assets/f03-customer-refresh/record-390-erp-unavailable.png).

## Usage

Open a customer at `/clientes/:code` and select Atualizar.

## Implementation notes

- The refresh state (including the visit-long `refreshed` flag) lives in the
  record page. Today no screen goes from one
  record straight to another without leaving the page; if one is added, reset
  the state per customer (for example with a route `key`).
- No new design system component or dependency.
