## 1. SDD

- [x] 1.1 Write the proposal, the `customer-lookup` delta, the design, and the tasks for the whole-row click (F04, US-004)
- [x] 1.2 Run `pnpm exec openspec validate fix-customer-row-link --strict`

## 2. Red

- [x] 2.1 Developer writes the tests: a Playwright test clicks the CNPJ cell of a row at 1280 px and expects the record; a component test expects exactly one link per row, named by the legal name
- [x] 2.2 Run the narrowest tests and confirm the Playwright test fails on its assertion while the one-link test already passes

## 3. Green

- [x] 3.1 Stretch the legal-name link over its row with CSS (design D1)
- [x] 3.2 Record the pattern in DESIGN.md "Responsive table/list"
- [x] 3.3 Run the narrowest tests and confirm they pass

## 4. Refactor

- [x] 4.1 Clarify names and comments without changing behavior; the suites stay green

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`
- [x] 5.2 Write `docs/changes/fix-customer-row-link.md`, evaluate the ADR, and update the index
