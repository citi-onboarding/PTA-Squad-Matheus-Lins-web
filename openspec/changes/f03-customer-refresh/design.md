## Context

See `proposal.md` for the motivation and `specs/customer-lookup/spec.md` for the
behavior.

- The record (`src/features/customer-lookup/components/customer-record-page.tsx`,
  F04) reads `GET /customers/:code` through `customerDetailQueryOptions`, keyed
  by session and code (RN-08), and validates it with `customerDetailSchema`.
- API calls go through the injected `ApiClient` (`src/shared/lib/api`), which
  adds the Bearer session and sends any 401 to the session rule.
- `ApiError` carries the status and the parsed problem body.
- The design system offers `Button` (with `busy`, which disables it and sets
  `aria-busy`) and `Alert` (`warning` tone uses `role="status"`).
- `formatRecifeDateTime` formats `dd/mm/aaaa às hh:mm`; `parseAbsolute` reads API
  date-times.

## Goals / Non-Goals

**Goals:**

- One request per activation, and the refreshed record written straight into
  the record's query cache.
- No new component, dependency, or store.

**Non-Goals:**

- Invalidating the search results (they refresh on their own next search).

## Decisions

### D1. A TanStack Query mutation that writes the detail cache

`refreshCustomer(client, code)` in `api/` posts to the route and validates the
answer with `customerDetailSchema`. The record page uses `useMutation`; on
success it calls `setQueryData` on the record's own query key, so the credit box
and fields re-render from the same data, and no second `GET` is sent. The
mutation's `isPending` drives `Button busy`, which blocks a second request.

- Alternative: `invalidateQueries` after the POST. Rejected: a second request and
  a moment with stale data, while the POST already answers the full detail.
- Alternative: keep the refreshed record in component state. Rejected by
  `AGENTS.md`: query results must not be duplicated outside TanStack Query.

### D2. Failure mapping in the record page

- 503 with a valid `lastUpdatedAt` in the body: the warning `Alert` with that
  time.
- 403 and 404: `removeQueries` for the record and show the existing final
  messages, so no protected data stays on screen (RN-08).
- 401: the shared client already ends the session.
- Anything else, including a 503 without a valid time: the same warning with the
  time of the record on screen.

The problem body is read with a small Zod schema, never trusted as typed.

### D3. "Atualizado em" after the first successful refresh in this visit

The label is "Dados de …" until a refresh succeeds on this page, then
"Atualizado em …" for the rest of the visit. The mutation's `isSuccess` cannot
drive it: a later refresh resets it while running or after failing. The refresh
hook keeps a boolean set on success instead; it is a fact about this visit, not
a copy of the query data. The time shown always comes from the cached record.

## Risks / Trade-offs

- [The portal now requires `lastUpdatedAt`; an API without backend PR #14 makes
  the record fail validation] → release the portal after the backend PR; noted
  in the PR.
- [Repeated clicks spend ERP calls] → the button is busy while a refresh runs;
  the API answers the ERP usage limit as 503.

## Migration Plan

No data migration. Release after backend PR #14. Rollback is reverting the PR.
