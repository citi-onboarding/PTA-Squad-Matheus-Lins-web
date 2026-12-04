## 1. SDD

- [x] 1.1 Audit the task against `docs/templates/task.md` and resolve the pending decisions
- [x] 1.2 Write proposal, design, and the `order-draft` delta spec
- [x] 1.3 Run `pnpm exec openspec validate f07-order-submission --strict`

## 2. Red

- [x] 2.1 Developer writes component tests for every submission state (sending, success, price dialog, credit, customer, ERP unavailable, 403, refusal, submission error, retry error, reopened SUBMITTING and SUBMIT_ERROR, non-price 409), with MSW for the API
- [x] 2.2 Write API boundary tests for the submit response and Problem Details schemas
- [x] 2.3 Add a Playwright + axe test for the submission states at 390, 768, and 1280 px
- [x] 2.4 Run the tests and record that they fail for the expected reason

## 3. Green

- [x] 3.1 Add the submit API function and Zod schemas
- [x] 3.2 Add the submit mutation and order re-read
- [x] 3.3 Render the submission states on the order screen with design system components
- [x] 3.4 Run the tests until green

## 4. Refactor

- [x] 4.1 Simplify the submission state handling with the tests green
- [x] 4.2 Run `pnpm typecheck` and `pnpm lint`

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Run `pnpm exec openspec validate f07-order-submission --strict`
- [ ] 5.3 Write `docs/changes/f07-order-submission.md` and open the pull request

## 6. Review fix

- [x] 6.1 Red: tests click "Enviar ao ERP" while a quantity change is saving, and while it fails
- [x] 6.2 Green: the send waits for the change queue (`onIdle`) and a failed change cancels it
- [x] 6.3 Run `pnpm verify`, `pnpm build`, and `pnpm test:e2e`
