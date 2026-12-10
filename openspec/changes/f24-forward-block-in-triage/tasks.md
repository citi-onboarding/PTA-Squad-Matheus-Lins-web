## 1. SDD

- [x] 1.1 Fill in `docs/tasks/forward-block-in-triage/task.md` with `citi-task-spec`
- [x] 1.2 Write the proposal, the `document-forwarding` delta spec, the design, and these tasks with `openspec-propose`
- [x] 1.3 Run `openspec validate f24-forward-block-in-triage --strict`

## 2. Red (`citi-tdd-cycle`)

- [x] 2.1 Developer writes the Testing Library + MSW tests in the triage screen: OTHER shows the block with the suggestion, forwarding reads the detail again, ORDER shows no block
- [x] 2.2 Developer adds the block to the Playwright + axe test at 390 px by keyboard
- [x] 2.3 Run the tests and confirm they fail for the expected reasons; typecheck clean
- [ ] 2.4 Checkpoint with the PM on the Red tests

## 3. Green

- [x] 3.1 `other` kept in the triage detail type; `otherAction` slot; composition in `src/app` with `otherDocumentSchema` and `key={id}`
- [x] 3.2 Run the tests until they pass

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior; rerun the tests

## 5. Consolidation

- [x] 5.1 Run the gates with `citi-verify-scope`
- [x] 5.2 Check in a real browser against the local API at 390 px and by keyboard only
- [x] 5.3 Write `docs/changes/f24-forward-block-in-triage.md` with `citi-close-change`; tick task 5.5 of `f24-document-forward`; update the index
- [x] 5.4 Review with `citi-review-change`
- [x] 5.5 Prepare the pull request into `develop` with `citi-prepare-pr`; commit, push, and open it after confirmation
