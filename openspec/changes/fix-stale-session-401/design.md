## Context

See `proposal.md` for the problem. Current state:

- `createApiClient` (`src/shared/lib/api/create-client.ts`) builds the request headers per call with `getAuthHeaders()`, and on a 401 calls `onUnauthorized(response)` before throwing `ApiError`. The hook never sees which headers the request carried.
- `createBrowserApiClient` (`src/shared/lib/api/client.ts`) passes `sessionAuthHeaders` (reads the current token) and `onUnauthorized: clearSessionToken`. The token is read when the request starts and cleared when the answer arrives, so a session change in between clears the wrong token.
- The F01 spec states "When any API call answers 401, the portal MUST discard the session". `f01-login` is merged but not archived, so `openspec/specs/auth` does not exist yet.

## Goals / Non-Goals

**Goals:**

- Tie the session effect of a 401 to the token the request was sent with.
- Keep authentication out of the transport core and keep existing `onUnauthorized` callers compatible.

**Non-Goals:**

- Aborting in-flight requests on sign-out (would also fix it, but changes every caller's error handling).
- Changing `session-token.ts`, the session query, or any screen.

## Decisions

### D1. The core passes the sent headers to the hook

`onUnauthorized(response, { headers })`, where `headers` is the `Headers` object the request was sent with. It is a generic transport fact, not an authentication rule, so the core still knows nothing about tokens.

Alternatives considered:

- Wrap `fetch` in the browser client to read the `Authorization` header and clear the token there. It keeps the core untouched but bypasses the existing hook and duplicates the 401 detection.
- Keep a "token in flight" variable in the browser client. Concurrent requests with different tokens would overwrite it.
- Compare a session counter instead of the token. Needs a new store API; the token is already the session identity.

### D2. The browser client compares the sent token with the current one

`client.ts` clears the session only when the sent `Authorization` header equals `Bearer <current token>`. A request sent without a token, or with another one, has no effect on the session. The comparison is in memory; the token is never logged or stored elsewhere (backend ADR 0005).

### D3. OpenSpec placement

A separate change in capability `auth` with an ADDED requirement that refines the F01 one. Because `f01-login` is not archived yet, its requirement "Any unauthorized API answer ends the session" is reworded in this change to "An unauthorized answer for the current session ends it", and its D2 now describes the refined hook, so the two active changes never contradict each other. Archive `f01-login` first, then this change; both requirements then hold in `openspec/specs/auth/spec.md` without editing. Rejected: leaving the F01 wording until the archive, which kept two contradictory active requirements and depended on someone remembering to reconcile them.

### D4. Tests

- `create-client.test.ts`: the hook receives the headers the request was sent with.
- `client.test.ts`: a request sent with token A answers 401 after the token became B → B is kept and the call rejects with 401; a request sent without a token answers 401 while a session exists → kept; the existing test, renamed "discards the session on a 401 for the current session", covers the current-token case.
- `auth-flow.test.tsx`: through the real router, a late 401 for the previous session does not leave the internal page.
- No Playwright change: no screen or route changes.

### D5. ADR

Not expected: a local, reversible refinement of an existing rule inside the web transport.

## Risks / Trade-offs

- [A caller replaces the `Authorization` header per request] → the comparison uses the header actually sent, so it still matches only the current session.
- [Two specs state the 401 rule until archive] → D3 records the reconciliation step.
