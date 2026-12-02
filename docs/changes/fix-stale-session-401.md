---
change_id: fix-stale-session-401
date: 2026-12-01
status: in-progress
owners: [thiagoac07]
tags: [f01, us-001, rn-08, auth, bugfix]
related_adrs: []
openspec_change: openspec/changes/fix-stale-session-401/
---

# A late 401 must not end a newer session

## Objective

A request sent with a previous session's token could answer 401 after a new sign-in and discard the new session's token, sending the user to `/entrar` without reason. A 401 now ends only the session whose token the request carried (F01, US-001, RN-08). Found in the PR #6 review and reproduced on F01.

## Change made

- `src/shared/lib/api/create-client.ts`: `onUnauthorized` receives a second argument, `{ headers }`, with the headers the request was actually sent with. The transport core still knows nothing about tokens, and hooks that read only the response keep working.
- `src/shared/lib/api/client.ts`: `onUnauthorized: clearSessionToken` became `endSessionIfCurrent`, which clears the token only when the sent `Authorization` header equals the current `Bearer <token>`. A shared `bearer(token)` helper builds the header for sending and for comparing, so the two cannot drift apart.
- OpenSpec alignment (PR #7 review): the `f01-login` requirement "Any unauthorized API answer ends the session" now reads "An unauthorized answer for the current session ends it", and its design D2 describes the refined hook, so the two active changes do not contradict each other (design D3). The known limitation in `docs/changes/f04-customer-portal.md` now points to this change.

## Resulting behavior

- A 401 for a request sent with the current session token still discards the session and shows `/entrar` (F01 behavior kept).
- A 401 that answers a request sent with a previous session's token after a new sign-in keeps the new session; the user stays on the internal page.
- A 401 for a request sent without a token leaves an existing session untouched.
- In every case the request itself still fails with `ApiError` status 401 for its caller.

## Impact

- **Flows**: only the session effect of a 401 changes. Expired sessions still end at once; no screen, route, or copy changes.
- **APIs**: no backend change. In the web transport, `ApiClientConfig.onUnauthorized` gains an optional second argument; existing callers remain compatible.
- **Security**: unchanged. The API still enforces authorization (RN-08); the token stays in memory and `sessionStorage` (backend ADR 0005), is compared in memory, and is never logged.
- **Environment, dependencies, and compatibility**: no new variable or dependency.
- **Risk**: low. If the `Authorization` format ever changed in one place only, sessions would stop ending on 401; the shared `bearer` helper and the existing "discards the session on a 401 for the current session" test guard against it.

## Validations executed

- `pnpm exec openspec validate fix-stale-session-401 --strict` → `Change 'fix-stale-session-401' is valid`.
- Red: `pnpm exec vitest run src/shared/lib/api src/app/auth-flow.test.tsx` → `Tests 4 failed | 35 passed (39)`, the 4 new tests failing on assertions (`expected null to be 'token-B'`, `expected null to be 'token-MANAGER'`, and the hook without the second argument), with the existing 401 test passing.
- `pnpm verify` (typecheck, lint, test, `openspec validate --all --strict`, skills check) → exit 0; `Test Files 24 passed (24)`, `Tests 140 passed (140)`; `Totals: 4 passed, 0 failed (4 items)`.
- `pnpm test:coverage` → exit 0; `Tests 140 passed (140)`; `All files | 97.46 | 96.31 | 96.46 | 98.01`; `shared/lib/api | 100 | 98.41 | 100 | 100`.
- `pnpm test:e2e` → `10 passed`.
- `pnpm build` → `tsc --noEmit` and `vite build` succeeded (`✓ built in 385ms`).
- `prettier --check` on every changed and new file → `All matched files use Prettier code style!`. The repository-wide `pnpm format:check` flags 52 files that are not part of this change; they only have CRLF line endings from the local Windows checkout (`core.autocrlf=true`).
- After merging `main` (with #6) into this branch on 2026-12-01: `pnpm verify` → `Tests 211 passed (211)`, `Totals: 5 passed, 0 failed (5 items)`; `pnpm test:coverage` → `All files | 97.33 | 95.53 | 97.32 | 98.47`, `shared/lib/api | 100 | 98.41 | 100 | 100`; `pnpm test:e2e` → `22 passed`; `pnpm build` and `pnpm format:check` passed.
- Manual browser check against the local API (Playwright): the seller signs in and her `/customers` request is held; she clicks Sair (the backend revokes her token) and the manager signs in; the held request is then released and the API answers a real 401. On `main` the manager was sent to `/entrar` and her token was discarded; on this branch she stayed on `/painel` with her token. A 401 for the current session (the manager token revoked through `POST /auth/logout`) still led to `/entrar`.

## Related artifacts

- Proposal: [`proposal.md`](../../openspec/changes/fix-stale-session-401/proposal.md)
- Spec: [`auth`](../../openspec/changes/fix-stale-session-401/specs/auth/spec.md)
- Design: [`design.md`](../../openspec/changes/fix-stale-session-401/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/fix-stale-session-401/tasks.md)
- Refined requirement: "Any unauthorized API answer ends the session" in [`f01-login`](../../openspec/changes/f01-login/specs/auth/spec.md).
- ADR: Not applicable. The change refines an existing rule inside the web transport: one optional hook argument and one comparison in the browser client. It does not change a durable boundary or a backend data contract, adds no dependency or provider, and does not create a new security invariant beyond the existing "the API enforces authorization; a 401 ends the session" (RN-08, backend ADR 0005). It is local and reversible.

## Usage

Not applicable: no consumer-facing usage changes. Code that creates an API client with its own `onUnauthorized` can read the sent headers from the second argument.

## Implementation notes

- `f01-login` is merged but not archived, so `openspec/specs/auth` does not exist yet and this rule enters as an ADDED requirement. When both changes are archived, archive `f01-login` first and reconcile its "any API call answers 401" wording with this requirement (design D3).
- Aborting in-flight requests on sign-out would also prevent the late 401, but was left out because it changes every caller's error handling.
