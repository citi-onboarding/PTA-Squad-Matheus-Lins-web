## 1. SDD

- [x] 1.1 Write the task, proposal, order-tracking spec, design, and tasks for F09 (US-009, EP-04, RN-08, RN-12, RN-13)
- [x] 1.2 Run `pnpm exec openspec validate f09-order-tracking --strict`

## 2. Red

- [x] 2.1 Developer writes API and view tests: response validation of the list, detail, and history; query parameters; status labels and tones; ERP number and source display
- [x] 2.2 Developer writes component and routing tests with MSW for every scenario: menu by role; list fields and order; filters in the URL; empty, no-match, loading-failure states; detail items and history; "Sistema" entries; 403, 404, and invalid id; shortcuts by `canEdit` and status; record block with orders, empty, finance without block, failure isolated (Refactor added the submitted text filter, the history failure, and the block retry, each proven by mutation)
- [x] 2.3 Developer writes design-system tests for `DataTable` and `StatusTimeline`
- [x] 2.4 Developer writes a Playwright + axe test for Meus pedidos and the detail at 390, 768, and 1280 px
- [x] 2.5 Add stubs with the final signatures that render nothing or reject with "Not implemented", so tests fail on assertions
- [x] 2.6 Run the new unit and component tests and confirm they fail on assertions; the e2e runs at Consolidation

## 3. Green

- [x] 3.1 Implement the schemas, API functions, and query options
- [x] 3.2 Implement `DataTable` and `StatusTimeline` and document them in DESIGN.md
- [x] 3.3 Implement Meus pedidos, the detail, and the record block
- [x] 3.4 Add the `orders` page rule, the menu entry, the routes, and the record slot
- [x] 3.5 Run `pnpm test` and confirm every test passes

## 4. Refactor

- [x] 4.1 Remove duplication and clarify names without changing behavior
- [x] 4.2 Run `pnpm test` and confirm the suite stays green

## 5. Consolidation

- [x] 5.1 Run `prettier --check` on changed files, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Check the screens in a real browser against the local API at 390, 768, and 1280 px, keyboard only
- [x] 5.3 Write `docs/changes/f09-order-tracking.md` from the template, evaluate the ADR, and update the index
- [x] 5.4 Review the change with `citi-review-change` and against the task text and acceptance criteria

## 6. Review fixes after merging main

- [x] 6.1 Red: a test opens `/pedidos/:id` of an order with `canEdit: false` and expects it read-only; an e2e clicks the total of an order row at 390 and 1280 px and expects the detail
- [x] 6.2 Green: the order screen reads `canEdit`; the "Ver pedido" link covers its row (DESIGN.md "Responsive table/list")
- [x] 6.3 Run `pnpm verify`, `pnpm build`, and `pnpm test:e2e`
