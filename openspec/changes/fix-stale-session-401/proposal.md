## Why

A request sent with a previous session's token can answer 401 after the user has signed in again. Today any 401 discards the current token, so that late answer ends the new session and sends the user to `/entrar` without reason (F01, US-001, RN-08). The PR #6 review found it while testing F04 and reproduced it on F01.

## What Changes

- A 401 discards the session only when the request that received it was sent with the current session token.
- A 401 for a request sent with another token, or without a token, leaves the current session untouched. The request still fails for its caller with status 401.
- The transport core passes the headers a request sent to the `onUnauthorized` hook as a second argument. The core stays unaware of authentication, and callers that use only the response keep working.

### Out of scope

- Backend changes, token expiry, or refresh tokens.
- Cancelling in-flight requests on sign-out or retrying after a 401.
- Any screen or copy change, and the F04 pull request (#6).

## Capabilities

### New Capabilities

- `auth`: a late 401 from a previous session does not end the current one. It refines the F01 requirement "Any unauthorized API answer ends the session" in the `f01-login` change, which is merged but not archived yet, so `openspec/specs/auth` does not exist and the rule enters as an added requirement.

### Modified Capabilities

None. The main `openspec/specs/` tree is still empty.

## Impact

- **Business**: users no longer lose a fresh session because of an answer that belonged to the previous one; an expired session still ends at once (RN-08).
- **Security**: unchanged. The API still enforces authorization; the token stays in memory and `sessionStorage` (backend ADR 0005) and is never logged. The comparison happens in memory.
- **API contract**: no backend change. In the web transport, `ApiClientConfig.onUnauthorized` gains an optional second argument `{ headers }`; existing hooks remain compatible.
- **Code**: `src/shared/lib/api/create-client.ts`, `src/shared/lib/api/client.ts`, and their tests.
