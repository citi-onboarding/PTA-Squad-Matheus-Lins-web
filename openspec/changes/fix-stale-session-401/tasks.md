## 1. SDD

- [x] 1.1 Write the proposal, the `auth` spec, the design, and the tasks for the late 401 fix (F01, US-001, RN-08)
- [x] 1.2 Run `pnpm exec openspec validate fix-stale-session-401 --strict`

## 2. Red

- [x] 2.1 Developer writes the tests for every scenario: the hook receives the sent headers (`create-client.test.ts`); late 401 with an older token and 401 without a token keep the session (`client.test.ts`); a late 401 for the previous session keeps the user on the internal page (`auth-flow.test.tsx`)
- [x] 2.2 Run the narrowest tests and confirm they fail on assertions, while the existing "discards the session on any 401" still passes

## 3. Green

- [x] 3.1 Pass the sent headers to `onUnauthorized` in the transport core
- [x] 3.2 Clear the session in the browser client only when the sent token is the current one
- [x] 3.3 Run `pnpm test` and confirm every test passes

## 4. Refactor

- [x] 4.1 Clarify names and comments without changing behavior
- [x] 4.2 Run `pnpm test` and `pnpm test:e2e` and confirm the suites stay green

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`
- [x] 5.2 Write `docs/changes/fix-stale-session-401.md`, evaluate the ADR, and update the index
- [x] 5.3 Review with `citi-review-change`, fix findings spec-first, and re-review
