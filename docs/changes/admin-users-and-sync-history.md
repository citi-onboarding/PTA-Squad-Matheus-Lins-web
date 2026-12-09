---
change_id: admin-users-and-sync-history
date: 2026-12-07
status: in-progress
owners: [Eduardo Feliciano Santos Rocha]
tags: [F01, US-001, US-002, RN-08, RN-14, RN-15]
related_adrs: []
openspec_change: openspec/changes/admin-users-and-sync-history/
---

# User administration and ERP sync history

## Objective

Give DistriLux administrators a place to provision and maintain Web accounts and inspect ERP synchronization attempts (Sprint 3 task #28, PRD §4.2).

## Change made

- Added `/admin/usuarios` and `/admin/sincronizacao` to the existing session-protected portal and ADMIN menu.
- Integrated `GET /users`, `POST /users`, `PATCH /users/{id}`, and `GET /sync/runs` through the injected Fetch client. Zod validates public responses. TanStack Query keys account reads by session and history reads by session and page.
- Kept account writes and their passwords outside the query and mutation caches. The form clears the password on submission, and the existing session check handles a successful self-edit.
- Reused the shared record tables, mobile cards and modal. The account form gives the modal a dedicated accessible description and uses the existing keyboard focus restoration.

## Resulting behavior

| Criterion | Verified behavior                                                                                                                                                                                                                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01      | ADMIN provisions a seller with an existing ERP code and sees the refreshed list. The seller signs in and sees their own synthetic portfolio only.                                                                                                                                              |
| CA02      | A duplicate email returns HTTP 409 and the form announces “E-mail já cadastrado. Informe outro endereço.”                                                                                                                                                                                      |
| CA03      | An unknown seller code returns HTTP 422 and the form announces “Código do vendedor não encontrado nos clientes do ERP.”                                                                                                                                                                        |
| CA04      | History shows ERP attempts in API order with Recife timestamps, outcomes, counts and safe error summaries. The real API returned 50 records on page one and the remaining record on page two, excluding historical loads. Keyboard pagination and loading, empty and retry states are covered. |
| CA05      | MANAGER, SELLER and FINANCE see the exact heading “Você não tem acesso a esta página” on direct navigation. Their menus omit both links and neither admin page issues an administrative read. The real API denied MANAGER on all four endpoints with 403.                                      |

- Editing sends only changed permitted fields. The email is editable (PM, 2026-12-08), an unchanged role is omitted, and administrators cannot demote themselves.
- Finance can be created and assigned like the other roles. A deactivated account stays listed with the "Desativada" badge; "Reativar" restores it directly, while "Desativar" first asks for confirmation in a dialog that names the account and says the person leaves the portal and the app at once. The "Situação" filter lists all, active, or deactivated accounts. The page refuses the administrator's own deactivation with the reason.
- A name-only edit preserves the affected session. The real API revoked the affected session after a password or role change. The Web test for self-password replacement verified the existing 401 sign-in flow.
- Both layouts preserve the fields and actions. Playwright verified keyboard use, focus restoration, no horizontal overflow, and zero violations under the configured axe rules at 390 and 1280 px.

## Impact

- The Web rollout depends on Backend PR #24. Integration used its approved commit `710c3bb`. Deploy the backend contract before the Web rollout. [Backend PR #24](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-Backend/pull/24)
- The existing `VITE_API_URL` configuration suffices. The Web change requires no dependency, environment variable or database migration.
- Reverting the Web change removes the routes and links. Persisted accounts and session revocations follow the backend policy.

## Validations executed

| Command                                                                                                                                                                  | Observed result                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                                                                                                                                      | All matched files used Prettier code style.                                                                                                          |
| `pnpm verify`                                                                                                                                                            | Typecheck, lint and skill checks passed. Vitest reported 49 files and 557 tests passed.                                                              |
| `pnpm build`                                                                                                                                                             | Typecheck and production bundle succeeded. Vite warned about a minified chunk above 500 kB.                                                          |
| `pnpm test:coverage`                                                                                                                                                     | 557 passed. Coverage was 97.01% statements, 94.77% branches, 97.77% functions and 98.22% lines.                                                      |
| `pnpm test:e2e`                                                                                                                                                          | 61 passed, including all four F01 browser and axe tests. Two isolated-backend scenarios were skipped in this run and passed in the real-backend run. |
| `pnpm test src/app/admin.test.tsx`                                                                                                                                       | 38 F01 Vitest tests passed.                                                                                                                          |
| `openspec validate --all --strict --no-interactive` (via `pnpm verify`)                                                                                                  | 13 passed, 0 failed.                                                                                                                                 |
| `git diff --check origin/main...HEAD` and `git diff --check`                                                                                                             | Exit code 0.                                                                                                                                         |
| `corepack pnpm exec playwright test -c "$F01_RESULTS/playwright-real.config.mjs" e2e/admin-backend.spec.ts --reporter=list,json --output="$F01_RESULTS/real-playwright"` | Two passed with an unmodified Backend `710c3bb` and all ten migrations applied to a disposable PostgreSQL database.                                  |
| `node "$F01_RESULTS/screenshots.cjs"`                                                                                                                                    | Real API checks confirmed HTTP 409, HTTP 422 and the ERP-only 50 + 1 history. Four screenshots captured both layouts using synthetic data.           |

The 44 F01 cases comprise 38 Vitest, four conventional Playwright and two real-backend Playwright cases. The first final `pnpm verify` run hit the 5 s timeout in CA01 while real integration was running concurrently. The complete rerun and coverage passed with `VITEST_MAX_WORKERS=2`, without test or timeout changes.

Red evidence recovered from the previous session. The Vitest selection `corepack pnpm exec vitest run src/app/admin.test.tsx` reported 38 expected failures. The Playwright selection `corepack pnpm exec playwright test e2e/admin.spec.ts e2e/auth.spec.ts e2e/customer-portal.spec.ts --retries=0` reported four expected 404-related failures and 19 passing regressions. Green added a wait for the successful admin redirect before direct navigation in the integration test. Refactor review retained the Green implementation after confirming that additional restructuring offered no concrete benefit.

## Related artifacts

- [Proposal](../../openspec/changes/admin-users-and-sync-history/proposal.md), [design](../../openspec/changes/admin-users-and-sync-history/design.md), and [tasks](../../openspec/changes/admin-users-and-sync-history/tasks.md).
- [User accounts specification](../../openspec/changes/admin-users-and-sync-history/specs/user-accounts/spec.md) and [ERP sync history specification](../../openspec/changes/admin-users-and-sync-history/specs/erp-sync-history/spec.md).
- [Vitest scenarios](../../src/app/admin.test.tsx), [responsive browser and axe scenarios](../../e2e/admin.spec.ts) and [real-backend scenarios](../../e2e/admin-backend.spec.ts).

| Screen           | 390 px                                                             | 1280 px                                                              |
| ---------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Users            | [Mobile](assets/admin-users-and-sync-history/users-390.png)        | [Desktop](assets/admin-users-and-sync-history/users-1280.png)        |
| ERP sync history | [Mobile](assets/admin-users-and-sync-history/sync-history-390.png) | [Desktop](assets/admin-users-and-sync-history/sync-history-1280.png) |

## Usage

Sign in as ADMIN and use **Usuários** to create or edit an account. When assigning SELLER, enter its ERP seller code. To hand a test account to the real person, edit its email and set a new password. Use **Desativar** instead of deleting an account, and **Reativar** to restore it. Open **Sincronização com o ERP** and use **Anterior** or **Próxima** to move between server pages.

For isolated acceptance testing, migrate a disposable database and seed ADMIN, MANAGER and FINANCE accounts, two customers from separate portfolios, 51 ERP runs and a historical load record. Start Backend `710c3bb` with its ERP scheduler disabled and point the Web build at its loopback URL. Supply the synthetic settings listed at the top of the real-backend test file.

## Implementation notes

- ADR evaluation. Not applicable. The Web composes existing authentication, transport, query, and design-system boundaries around the agreed backend contract. Authorization, session revocation and credential invariants follow existing policies. The optional modal description and form orchestration are local choices with no new dependency or infrastructure.
- The current ERP-only projection follows the approved technical contract. Formal PM alignment on this scope remains pending in the available record.
- Review approved against `origin/main` at `d620891`. Some long values wrap across lines at narrow widths. The keyboard, accessibility and overflow checks passed.
