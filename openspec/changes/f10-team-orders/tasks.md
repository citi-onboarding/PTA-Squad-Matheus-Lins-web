## 1. SDD

- [x] 1.1 Fill in `docs/tasks/team-orders/task.md` with `citi-task-spec`
- [x] 1.2 Write the proposal, the `order-tracking` delta spec, the design, and these tasks with `openspec-propose`
- [x] 1.3 Run `openspec validate f10-team-orders --strict`

## 2. Red (`citi-tdd-cycle`)

- [x] 2.1 Developer writes the Testing Library + MSW tests: manager team view with Vendedor column, seller filter in the request and address, seller keeps Meus pedidos, finance statuses in the filter, finance detail without actions, menu label by role
- [x] 2.2 Developer writes the Playwright + axe test at 390 px by keyboard for the team view
- [x] 2.3 Run the tests and confirm they fail for the expected reasons; typecheck clean
- [ ] 2.4 Checkpoint with the PM on the Red tests

## 3. Green

- [x] 3.1 Role access and menu label; `team` view, sellers query and filter, address param; finance statuses and labels; DESIGN.md rows
- [x] 3.2 Run the tests until they pass

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior; rerun the tests

## 5. Consolidation

- [x] 5.1 Run the gates with `citi-verify-scope`
- [x] 5.2 Check in a real browser against the local API at 390 px and by keyboard only
- [x] 5.3 Write `docs/changes/f10-team-orders.md` with `citi-close-change`, evaluate the ADR, update the index
- [x] 5.4 Review with `citi-review-change`
- [x] 5.5 Prepare the pull request into `develop` with `citi-prepare-pr`; commit, push, and open it after confirmation
