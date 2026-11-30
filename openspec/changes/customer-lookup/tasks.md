## 1. SDD

- [x] 1.1 Review the approved F04 task, design, ADR and specification traceability.
- [x] 1.2 Obtain the original wireframe or a Product-approved substitute. Compare field, action, state and flow inventory with the PRD, update CR-01 through CR-04 as needed and link the approved reference. Wait for the web visual foundation.
- [x] 1.3 Confirm readiness with the user and obtain explicit approval before starting RED.

SDD evidence: inspect the official desktop customer capture, index and adjacent listing in the workspace instructions. Confirmed requirements are ready for RED with the stakeholder's explicit writing approval. Original narrow rendering and alternate state parity remain open.

## 2. RED

- [x] 2.1 Write Vitest and Testing Library cases for each CR scenario, plus Playwright and axe checks for 390 px and wide desktop. Use fixtures for active, blocked, inactive, denied, missing amounts, overdue titles, portal orders, churn, timestamps and supplied action availability.
- [x] 2.2 Execute the narrowest tests and record assertion failures. Explain GREEN in Brazilian Portuguese and obtain explicit approval before proceeding.

RED evidence for the captured active case: the route-level Vitest tests and Chromium checks at 1440 CSS px and 390 CSS px reached the application fallback. Identification, financial summary, ERP refresh, risk and portal orders failed on missing UI assertions. Keyboard, contrast and reflow checks remain downstream of rendering the record. The expanded suite also asserted blocked and inactive states, denied access, missing amounts, stale ERP data, populated overdue titles and focus restoration. All 12 focused tests failed before implementation and passed after it.

## 3. GREEN

- [x] 3.1 Compose the approved record with fixture-backed data and shared contracts. Retain information and allowed actions across widths.
- [x] 3.2 Execute the narrow tests and record passes. Explain REFACTOR in Brazilian Portuguese and obtain explicit approval before proceeding.

GREEN evidence: the fixture-backed record is available at `/clientes/C0016`. The final suite passed 79 Vitest cases and seven Playwright cases including both record viewports. Formatting, lint, typecheck, build, coverage and strict OpenSpec passed. Visual inspection with Impeccable led to a more compact narrow header and a quieter risk surface, using the approved badge and icon for emphasis. The action affordances explain their destination in this visual proposal. No integration is required to inspect the record. The subsequent record and variant REFACTOR evidence is recorded below.

## 4. REFACTOR

- [x] 4.1 Improve structure while preserving behavior and rerun the relevant tests.

Final REFACTOR evidence: the credit progress indicator is shared with the commercial catalog, and the presentation contract is independent of synthetic fixtures. The same 24 focused tests passed before and after. The full web gates passed (79 Vitest cases, 7 Chromium cases, 97.34% line coverage). The Impeccable captures match GREEN pixel for pixel at 1440 px and 390 px. Keyboard traversal, Escape/focus return, text at 200% and sampled contrast were verified in Chromium. Original 390 px source, uncaptured states and actual action transitions remain open. Logs and review artifacts are under `Intruções/F04-evidencias/refactor-final/` in the shared workspace.

Variant follow-up REFACTOR: the user explicitly approved GREEN and authorized this phase on 2026-11-29. Review of the approved behavior and implementation found no structure change needed within scope. The focused rerun passed 20 cases, including eight variant regressions. See the consolidation evidence directory, including `validacao-final/`. Remote CI, client feedback and archive remain open.

## 5. Consolidation

- [x] 5.1 Run format, verify, coverage, build and Playwright. Record before and after evidence for the known desktop and 390 px scenarios.
- [ ] 5.1.1 Confirm Product decisions for states and transitions left open in the team-edition wireframe.
- [x] 5.2 Validate this change with strict OpenSpec and prepare the change summary from the repository template. Link evidence, ADR and known limitations.
- [x] 5.3 Review the change and prepare the repository PR text for main with evidence, risks and rollback.
- [ ] 5.3.1 Obtain one approval and green remote CI.
- [x] 5.4 Package the design system and redesigned record for presentation before the 2026-11-30 deadline.
- [ ] 5.4.1 Confirm client receipt and record actual channel and feedback when available. Recheck the merged build.
- [ ] 5.5 Sync the accepted delta and update the change index as applicable. Archive only after validation and explicit confirmation immediately before moving the change.

The local verification and PR text are recorded in the consolidation package. Acceptance items covering uncaptured references or device checks, PR approval, remote CI, the canonical commit pin and post-merge steps remain open where applicable.

The requester approved the visual proposal and reported forwarding it for validation on 2026-11-29. Feedback is pending. The original team-edition offline HTML informed the visual presentation.
