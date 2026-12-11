## 1. SDD

- [x] 1.1 Prepare the F01 task and define the auth delta and implementation design.
- [x] 1.2 Validate the change with `openspec validate f01-admin-landing --strict`.

## 2. Red

- [x] 2.1 Write or update Vitest and Testing Library coverage for role homes, the guarded legacy redirect and browser history, the visitor return flow, and the three admin links. Reuse existing MSW fixtures.
- [x] 2.2 Update the Playwright admin sign-in and navigation assertions and exercise the landing page with the existing axe checks.
- [x] 2.3 Run the focused tests and record the expected assertion failures and passing regression cases.

### Red evidence

```sh
pnpm test src/app/admin.test.tsx src/app/auth-flow.test.tsx src/app/customer-portal.test.tsx src/app/history-load-report.test.tsx src/features/auth/__tests__/role-access.test.ts -t 'administrative navigation|valid sign-in|legacy entry|signed-in .* from /|after a sign-out|sends .* to /|only the .*menu items and Sair|access to Carga do histórico'
```

```text
AssertionError: expected '/admin' to be '/admin/usuarios' // Object.is equality
AssertionError: expected [ 'Administração', …(3) ] to deeply equal [ 'Carga do histórico', …(2) ]
Tests  7 failed | 32 passed | 123 skipped (162)
```

Six destination assertions received `/admin`. The seventh failure found the obsolete menu item. The existing role denials, visitor sign-in redirect, other role homes, and navigation to the three active pages passed.

```sh
VITE_API_URL=http://localhost:3001 pnpm test:e2e e2e/admin.spec.ts -g 'opens the labelled user form by keyboard'
```

```text
Error: expect(page).toHaveURL(expected) failed
Expected pattern: /\/admin\/usuarios$/
Received string:  "http://127.0.0.1:4173/admin"
2 failed
```

Chromium reproduced the post-sign-in URL mismatch at 390 px and 1280 px before reaching the legacy-entry and axe assertions. The opt-in real Backend scenario was updated for the new URL and was outside this focused run.

## 3. Green

- [x] 3.1 Add the guarded replace redirect, update the ADMIN home, and remove the obsolete link and unused placeholder.
- [x] 3.2 Rerun the focused tests and record the passing results.

### Green evidence

The same focused commands from Red passed:

```text
Test Files  5 passed (5)
     Tests  39 passed | 123 skipped (162)
```

```text
2 passed (42.3s)
```

Chromium passed at 390 px and 1280 px, including the admin sign-in, legacy-entry redirect, and axe assertions. The history-load menu test now asserts that exactly one link is current and that its accessible name is "Carga do histórico".

`pnpm typecheck` passed during Playwright's web-server build. `pnpm format:check`, `pnpm exec openspec validate f01-admin-landing --strict`, and `git diff --check` also passed.

## 4. Refactor

- [x] 4.1 Review the focused diff for unnecessary code and rerun the focused tests.

### Refactor evidence

Removed the menu's exact-match calculation. No remaining menu path is a prefix of another menu path, and no source references to the removed placeholder or helper remain.

- `pnpm verify` → `Tests  1123 passed (1123)`, including the F01 role, history, and menu cases. Strict OpenSpec validation reported `Totals: 27 passed, 0 failed (27 items)`.
- `pnpm test:e2e` → `2 skipped / 134 passed (4.7m)`, including both F01 Chromium and axe cases.

## 5. Consolidation

- [x] 5.1 Run format, verify (including typecheck, lint, tests, and strict OpenSpec validation), coverage, Playwright, and build.
- [x] 5.2 Write the change summary, record the ADR evaluation, and review the diff.
- [x] 5.3 Open the pull request against develop and link the GitHub Actions checks.

### Consolidation evidence

- Base: `origin/develop` at `a0561a9377a7a6fbf157ba2a8b9cea679b909b3a`.
- `pnpm format:check` → `All matched files use Prettier code style!`.
- `pnpm build` → `✓ built in 1.27s`.
- `pnpm test:coverage` → `Tests  1123 passed (1123)`; 95.55% statements, 93.19% branches, 96.93% functions, 96.49% lines overall. The configured shared-library thresholds passed.
- Optional disposable Backend tests were skipped. PM acceptance was not recorded.
- [Change summary](../../../docs/changes/f01-admin-landing.md)
- [Pull request #34](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-web/pull/34) and [live CI results](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-web/pull/34/checks).
