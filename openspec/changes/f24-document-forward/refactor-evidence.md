# Refactor evidence - f24-document-forward (web)

Date: 2026-12-09. No production or test change.

## Review

- The feature follows the layers of AGENTS.md: types validated with Zod, API
  functions with the injected client, query options keyed by session, view
  texts in `lib`, components that only render; the app layer passes the
  session token and imports no feature from another feature.
- Kept as is: `noteError` and `NOTE_MAX_LENGTH` repeat the churn-risks
  feature's 500-character rule. Promoting them to `src/shared` would change
  another feature, outside this change's scope; noted as a possible later
  cleanup.

## Same tests and checks

```text
$ pnpm typecheck
$ tsc --noEmit
(no errors)

$ pnpm exec eslint src/features/document-forwarding src/app
(no errors)

$ pnpm exec vitest run --maxWorkers=2 src/app/document-forwarding.test.tsx src/features/document-forwarding src/app/customer-portal.test.tsx src/features/auth
      Tests  98 passed (98)
```
