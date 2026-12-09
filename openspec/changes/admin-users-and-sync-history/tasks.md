## 1. SDD

- [x] 1.1 Confirm the Web baseline and toolchain. Read PRD §4.2, the offline prototype, the Web design system and active auth deltas, and the backend contract at `710c3bb`.
- [x] 1.2 Specify account administration and ERP history. Record the prototype adaptations, session handling, and test plan.
- [x] 1.3 Validate the proposal, design, deltas, and tasks with strict OpenSpec validation.
- [x] 1.4 Record technical SDD approval, the confirmed seller-code field and FINANCE edit behavior, and the existing ERP_SYNC contract.

## 2. Red

- [x] 2.1 After explicit Red approval, write the account acceptance and regression tests from the [user accounts delta](specs/user-accounts/spec.md). Use the existing Web router, Testing Library, Vitest and MSW at the HTTP boundary. Cover CA01–CA03, partial edits, unsupported data, self-demotion prevention, password handling and session expiry.
- [x] 2.2 Write the tests from the [ERP history delta](specs/erp-sync-history/spec.md) for CA04, history fields and order, page requests and boundaries, empty/loading/error/retry states and invalid responses. Test menu and both direct routes for CA05 including other roles and unauthenticated visitors.
- [x] 2.3 Add Playwright and axe coverage for both pages, including labelled cards at 390 px, keyboard dialog and pagination use, and desktop presentation. Define the automated acceptance run against the real API for portfolio isolation, direct API denial and session revocation.
- [x] 2.4 Run the smallest relevant suites against the Web baseline. Record the exact commands and expected assertion failures that prove missing behavior.

| Acceptance criterion                            | Delta scenarios                                                                                                 | Evidence                                                                                                  |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| CA01 — Provision a seller with an existing code | User accounts: An administrator provisions a seller                                                             | Router flow and browser verification with the real backend and two synthetic portfolios                   |
| CA02 — Report a duplicate email                 | User accounts: The email is already in use                                                                      | Router flow with a 409 Problem Details response                                                           |
| CA03 — Report a nonexistent seller code         | User accounts: The seller code does not exist                                                                   | Router flow with a 422 Problem Details response                                                           |
| CA04 — Read synchronization attempts            | ERP sync history: The API returns attempts with different outcomes                                              | Router flow for every field and browser coverage for narrow and desktop layouts                           |
| CA05 — Deny a manager direct access             | User accounts: Another role opens the user page. ERP sync history: Another role opens the history page directly | Router flow for exact denial and absent API calls, with real backend checks for 403 on all four endpoints |

## 3. Green

- [x] 3.1 After explicit Green approval, compose both protected routes and menu links in the app. Build the account list and form with the four-role response projection, three allowed assignments, and validated API reads and writes.
- [x] 3.2 Add safe Portuguese feedback, list refresh, and the existing session check following a successful self-edit. Keep account credentials out of logs, storage and caches.
- [x] 3.3 Build the paginated read-only history using the validated ERP-only projection and the existing UI and Recife formatters.
- [x] 3.4 Rerun the narrow tests and Playwright coverage. Against backend commit `710c3bb` and disposable PostgreSQL, verify CA01–CA05, all four API denials for MANAGER, and session effects with synthetic users, portfolios and synchronization runs. Record the exact commands and results.

## 4. Refactor

- [x] 4.1 After explicit Refactor approval, apply only changes with a concrete readability or maintainability benefit. Record the outcome even if no code change is warranted.
- [x] 4.2 Rerun the relevant suites and record the results. Run `pnpm format:check`, `pnpm verify` (including typecheck and strict OpenSpec validation), `pnpm build`, `pnpm test:coverage` and `pnpm test:e2e` through the applicable verification flow.

## 5. Code review

- [x] 5.1 Review the diff for Task #28 scope, API compatibility, authorization, credential handling, accessibility, acceptance traceability and introduced regressions.

## 6. Consolidation

- [x] 6.1 Write the change summary and update the change index from actual validation evidence. Evaluate the ADR criteria against the delivered implementation.

## 7. Pull request

- [x] 7.1 Keep phase commits separate. Prepare the English PR using exactly the requested `What I Did:` and `How to Test:` sections. Include the backend dependency, screenshots, scenario coverage and real Red, Green and Refactor evidence.
- [ ] 7.2 Wait for explicit push and PR authorization. Leave the change active for review.

## 8. PM additions of 2026-12-08 (implemented in the PM review)

- [x] 8.1 Merge `origin/main`: the admin menu keeps main's icons and the F12 "Carga do histórico" item, and gains "Usuários" and "Sincronização com o ERP"; both routes sit beside `/admin/carga`.
- [x] 8.2 Spec: editable email, FINANCE offered like the other roles, the "Desativada" badge, "Desativar" and "Reativar", the "Situação" filter, and the refusal of the administrator's own deactivation; design D5.
- [x] 8.3 Red: `pnpm exec vitest run src/app/admin.test.tsx` gave `Tests 18 failed | 28 passed (46)`: the strict account schema refused `active` and the new behavior was missing.
- [x] 8.4 Green: `Tests 46 passed (46)`; `pnpm exec playwright test e2e/admin.spec.ts` `4 passed` with a deactivated account at 390 and 1280 px; a probe at 320, 360, 390, 768, and 1280 px found no horizontal page scrolling on both pages or in the open form. Screenshots retaken.

- [x] 8.5 Spec (PM review of 2026-12-08): "Desativar" asks for confirmation in the shared modal before sending `active: false`; closing it cancels with no request. Design D5 updated.
- [x] 8.6 Red: `NODE_OPTIONS=--no-experimental-webstorage pnpm exec vitest run src/app/admin.test.tsx` gave `Tests 2 failed | 45 passed (47)`; both failures are `Unable to find role="dialog" and name "Desativar a conta de Caio Vendedor?"`. Playwright case added for the dialog at 390 and 1280 px.
- [x] 8.7 Green (confirmed by the PM): "Desativar" opens the shared modal and only "Desativar conta" sends the request. `Tests 47 passed (47)`; `pnpm exec playwright test e2e/admin.spec.ts --workers=1` gave `6 passed`.

## Completion evidence

The Refactor review retained the Green implementation. The [change summary](../../../docs/changes/admin-users-and-sync-history.md) records validation results, the targeted review, the ADR evaluation and the four screenshots. Publication authorization remains pending.
