## 1. SDD

- [x] 1.1 Fill in the task (`docs/tasks/order-builder/task.md`)
- [x] 1.2 Write proposal, `order-draft` spec, and design; run `openspec validate f05-order-builder --strict`

## 2. Red (developer writes the tests first)

- [x] 2.1 Write route tests in `src/app/order-builder.test.tsx` (MSW for HTTP) for every scenario of the `order-draft` spec except the widths
- [x] 2.2 Write the API contract tests in `src/features/order-draft/__tests__/order-api.test.ts`
- [x] 2.3 Write the unit tests for `formatRecifeTime` and the `MobileActionBar` fixed option
- [x] 2.4 Write Playwright + axe tests in `e2e/order-builder.spec.ts` for the widths and the fixed footer at 390 px; the F04 provisional-page e2e keeps working because `/pedidos/novo` without a customer still shows the "Novo pedido" title
- [x] 2.5 Run the narrowest tests and confirm they fail on assertions

## 3. Green

- [x] 3.1 Add the schemas and API functions of `order-draft`
- [x] 3.2 Add the query options and the order mutations
- [x] 3.3 Add `formatRecifeTime` and the `MobileActionBar` fixed option, and document the fixed bar in `DESIGN.md`
- [x] 3.4 Build the screen (header, search, items, limit box, block, messages) and the routes `/pedidos/novo` and `/pedidos/:id`
- [x] 3.5 Run the narrow tests until they pass

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior and rerun the tests

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Check the screen in a browser against the local API at 390, 768, and 1280 px and with the keyboard
- [x] 5.3 Write `docs/changes/f05-order-builder.md`, decide the ADR, and update the changes index
- [x] 5.4 Review with `citi-review-change` and against the task text; fix findings spec-first

## 6. Review fixes (citi-review-change, 2026-12-02)

- [x] 6.1 Update the spec and design: product search loading and failure, the generic 422 message, no available limit, a non-numeric order id, derived values, and changes saved in sequence; run `openspec validate --strict`
- [x] 6.2 Red: route and unit tests for the new scenarios
- [x] 6.3 Green: implement the fixes
- [x] 6.4 Refactor: none needed
- [x] 6.5 Spec and tests for a generic failure when opening or loading an order, with "Tentar de novo"
- [x] 6.6 Spec, Red, and Green for the browser-check bugs: typing kept while another line is answered, a quantity sent once, and Enter using only the typed term's results
- [x] 6.7 Spec, Red, and Green: a failed change shows its message while another change waits
- [x] 6.8 Spec, Red, and Green: back to the saved quantity while a change waits, Enter twice in the search, and the sum notice for a queued add
- [x] 6.9 Spec, Red, and Green: an Enter that waits is dropped when the text changes, and queued new products count toward 50 items
- [x] 6.10 Spec, Red, and Green: customer name loading and failure, and no move to the order after leaving; refactor the open and search orchestration into hooks (AGENTS.md single responsibility)
- [x] 6.11 Spec, Red, and Green: leaving waits for pending changes, and the sum notice can be dismissed; refactor the change hook into data (queries) and screen state (hooks) with pure rules in lib
- [x] 6.12 Spec, Red, and Green: an Enter that waits is dropped when the seller leaves the screen
- [x] 6.13 Spec, Red, and Green: changes and the open fail at once when offline, and the fixed footer never covers the focus; move the search hook to hooks/
- [x] 6.14 Rerun the gates and update the change summary (review rounds stopped after eight; each finding was confirmed by a failing test first)

## 7. PR #9 review fixes

- [x] 7.1 Spec: the full limit summary in the phone footer, `/pedidos/0` as not found, and the 100-character search limit; run `openspec validate --strict`
- [x] 7.2 Red: tests for the three scenarios
- [x] 7.3 Green: implement them
- [x] 7.4 Gates, change summary, and the corrected Red evidence in the PR description

## 8. Design system review (2026-12-03)

- [x] 8.1 Red: the limit block uses the warning variant (DESIGN.md maps "Bloqueado por crédito" to warning, separate from errors), and every usage bar uses the 8 px `progress-track` height; both tests fail on the error tone and the 6 px footer bar
- [x] 8.2 Green: `OrderLimitBlock` uses `Alert tone="warning"` and `OrderSummaryBar` uses `h-2`
- [x] 8.3 Gates and change summary
