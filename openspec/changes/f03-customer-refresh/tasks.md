## 1. SDD

- [x] 1.1 Fill in the task (`docs/tasks/customer-refresh/task.md`)
- [x] 1.2 Write proposal, `customer-lookup` delta spec, and design; run `openspec validate f03-customer-refresh --strict`

## 2. Red (developer writes the tests first)

- [x] 2.1 Write route tests in `src/app/customer-portal.test.tsx` (MSW for HTTP) for every scenario of "The record shows when its data was last confirmed", "The record can be refreshed from the ERP", and "A failed refresh keeps the record and explains"
- [x] 2.2 Write the API contract test for `refreshCustomer` in `src/features/customer-lookup/__tests__/customer-api.test.ts`
- [x] 2.3 Add a Playwright + axe test in `e2e/customer-portal.spec.ts` for "The refreshable record fits every width"
- [x] 2.4 Run the narrowest tests and confirm they fail on assertions

## 3. Green

- [x] 3.1 Add `lastUpdatedAt` to `customerDetailSchema` and the `refreshCustomer` API function
- [x] 3.2 Add the Atualizar button, the data time, the mutation, and the failure mapping to the record page
- [x] 3.3 Run the narrow tests until they pass

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior and rerun the tests

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Check the record in a browser against the local API at 390, 768, and 1280 px and with the keyboard
- [x] 5.3 Write `docs/changes/f03-customer-refresh.md`, decide the ADR, and update the changes index
- [x] 5.4 Review with `citi-review-change` and fix findings spec-first

## 6. Follow-up: keep "Atualizado em" during and after a later refresh

- [x] 6.1 Red: route test for "Refresh again after a successful refresh"
- [x] 6.2 Green: keep the label for the rest of the visit (design D3)
- [x] 6.3 Refactor if needed; rerun the gates and update the change summary

## 7. Review fixes (time of the data after a failed refresh)

- [x] 7.1 Update the spec and design: after any refresh failure the message uses the time of the data on screen (D2)
- [x] 7.2 Red: regression test in `src/app/customer-portal.test.tsx` for a 503 whose `lastUpdatedAt` is newer than the record on screen
- [x] 7.3 Green: the failure message reads only the record's time, and the unused problem schema is removed
- [x] 7.4 Refactor, then run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 7.5 Update `docs/changes/f03-customer-refresh.md`, review with `citi-review-change`, and update the pull request
