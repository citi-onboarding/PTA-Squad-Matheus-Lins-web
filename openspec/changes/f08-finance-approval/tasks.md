## 1. SDD

- [x] 1.1 Fill in `docs/tasks/finance-approval/task.md` with `citi-task-spec` and settle decisions D1-D5
- [x] 1.2 Write the proposal, the `finance-approval` spec, the design, and these tasks with `openspec-propose`
- [x] 1.3 Run `openspec validate f08-finance-approval --strict`

## 2. Preparatory refactor (behavior unchanged)

- [x] 2.1 Move the price dialog and the failed-send reading to `src/shared` (design D3); `order-draft` imports them from there
- [x] 2.2 Run the `order-draft` tests and typecheck; all green before any new test

## 3. Red (`citi-tdd-cycle`)

- [x] 3.1 Developer writes MSW handlers and fixtures in the #34 shape (forward, queue, approval, refusal, detail fields, listing statuses)
- [x] 3.2 Developer writes Vitest + Testing Library tests for the forward: required and too-long justification, seller and manager forward, not offered for other statuses, 409 reread, other failures
- [x] 3.3 Developer writes tests for the queue: fields in reais, negative limit, API order, loading, empty, error with retry, denial for other roles, menu entry for finance only
- [x] 3.4 Developer writes tests for the approval: ERP number and order leaves the queue, price dialog with descriptions and code fallback, confirm with `priceReviewId`, close without request, 502, 422 kinds, 409, other failures
- [x] 3.5 Developer writes tests for the refusal: required and too-long reason, success, failures
- [x] 3.6 Developer writes tests for labels and filter: three labels in detail, history, Meus pedidos, and customer orders; justification and refusal reason in the detail; filter asks for each status
- [x] 3.7 Developer writes the Playwright + axe test of the whole flow at 390 px by keyboard and the axe check at 1280 px
- [x] 3.8 Run the tests and confirm they fail for the expected reasons; typecheck clean
- [x] 3.9 Checkpoint with the PM on the Red tests

## 4. Green

- [x] 4.1 Status labels, filter statuses, detail fields, and DESIGN.md rows
- [x] 4.2 `finance-approval` feature: Zod schemas, API functions, queue query, mutations, messages
- [x] 4.3 Forward dialog and the `forwardAction` slot in the order detail
- [x] 4.4 Queue page (table and cards), approval with the shared price dialog, refusal dialog
- [x] 4.5 `role-access` page, `/financeiro/fila` route, and menu entry
- [x] 4.6 Run the tests until they pass

## 5. Refactor

- [x] 5.1 Improve structure without changing behavior; rerun the tests

## 7. Builder forward (PM decision 2026-12-11, design D8)

- [x] 7.1 Update the spec, proposal, design, and task with `openspec-update-change`; run `openspec validate f08-finance-approval --strict`
- [x] 7.2 Developer writes the Red tests for the builder forward: draft sent then forwarded, blocked order forwarded without a send, send not blocked, price change, forward failure after the block, blank and long justification, no button within the limit; Playwright + axe at 390 and 1280 px
- [x] 7.3 Run the tests and confirm they fail for the expected reasons
- [x] 7.4 Green: `forwardAction` slot and `prepare()` in `order-draft`, `prepare` in the forward button, builder slot in `src/app`
- [x] 7.5 Refactor; rerun the tests and the gates of 6.1

## 8. Review fixes (6.4 review, 2026-12-11)

- [x] 8.1 Update the spec, design, and tasks with `openspec-update-change`: one approval at a time in the queue, and no send or forward when a pending change brings the builder order within the limit; run `openspec validate f08-finance-approval --strict`
- [x] 8.2 Developer writes the Red tests: every order's "Aprovar" and "Recusar" disabled while an approval runs; nothing sent or forwarded when a pending change brings a draft or a credit-blocked order within the limit
- [x] 8.3 Run the tests and confirm they fail for the expected reasons
- [x] 8.4 Green: disable every queue order's actions while an approval runs; `prepare()` checks the saved order's excess after the wait
- [x] 8.5 Refactor; rerun the tests and the gates of 6.1; update `docs/changes/f08-finance-approval.md`

## 9. Limit check before the builder forward (PM review 2026-12-11)

- [x] 9.1 Update the spec, proposal, design, and task: the builder forward recalculates the limit without a send; covered → nothing sent and the seller is told to send; ERP unreadable → nothing sent; run `openspec validate f08-finance-approval --strict`
- [x] 9.2 Red: limit covered (draft and credit-blocked), limit check failed, the recalculation before the send, and no recalculation for a blank justification or a pending change within the limit
- [x] 9.3 Green: `refreshOrderCustomer` and the recalculation in `prepareForward`; the e2e answers the refresh
- [x] 9.4 Rerun the gates of 6.1

## 6. Consolidation

- [x] 6.1 Run the gates with `citi-verify-scope` (`format:check`, `verify`, `test:coverage`, `build`, `test:e2e`)
- [x] 6.2 Check in a real browser against the local API at 390 and 1280 px and by keyboard only; capture screenshots
- [x] 6.3 Write `docs/changes/f08-finance-approval.md` with `citi-close-change`, evaluate the ADR, update the index
- [x] 6.4 Review with `citi-review-change`
- [x] 6.5 Prepare the pull request into `develop` with `citi-prepare-pr`; the developer opens it
- [ ] 6.6 After the merge and an explicit confirmation: `openspec archive`, mark `docs/changes` as shipped, update the indexes
