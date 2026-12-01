## 1. SDD

- [x] 1.1 Write proposal, portal-shell and customer-lookup specs, design, and tasks for F04 web (US-004, US-002, RN-01, RN-02, RN-08, RN-13)
- [x] 1.2 Run `pnpm exec openspec validate f04-customer-portal --strict`

## 2. Red

- [x] 2.1 Developer writes unit tests for the sync summary, time formatting, and customer view helpers
- [x] 2.2 Developer writes component tests through the real router with MSW for every spec scenario (search results, CNPJ term, Vendedor column, empty, search retry, open record, active, blocked, inactive, overdue, negative limit, 403, 404, record retry, sync header, never synced, status unavailable, ERP banner, ERP down before any sync, menus by role including finance and admin, results table on a wide screen, finance without Novo pedido, another user on the same tab, same user back with another role after Sair and without Sair, focus kept after Enter, usage above the limit, zero limit with debt)
- [x] 2.3 Developer writes `e2e/customer-portal.spec.ts` (keyboard search and record, axe, 390 px and desktop, drop-down menu) and updates the moved fixture route in the existing tests
- [x] 2.4 Add stubs with the final signatures so tests fail on assertions
- [x] 2.5 Run `pnpm test` and confirm the new tests fail

## 3. Green

- [x] 3.1 Implement the sync-status feature (schema, call, query, summary, indicator, banner)
- [x] 3.2 Implement the customer-lookup API layer, view helpers, search page, and record page
- [x] 3.3 Implement the portal layout and menu, the router changes, the `new-order` page access, and the default MSW handlers
- [x] 3.4 Run `pnpm test` and `pnpm test:e2e` and confirm every test passes

## 4. Refactor

- [x] 4.1 Remove duplication and clarify names without changing behavior
- [x] 4.2 Run `pnpm test` and `pnpm test:e2e` and confirm the suites stay green

## 5. Consolidation

- [x] 5.1 Check the seven acceptance criteria in the browser against the local API with seeded users, at 390 px and with the keyboard (Docker required)
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`
- [x] 5.3 Write `docs/changes/f04-customer-portal.md`, evaluate the ADR, and update the index
- [x] 5.4 Review with `citi-review-change` and against the task text, fix findings, and re-review
