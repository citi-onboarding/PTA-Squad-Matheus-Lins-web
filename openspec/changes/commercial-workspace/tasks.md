## 1. SDD

- [x] 1.1 Review the approved F04 task, design, ADR and specification traceability.
- [ ] 1.2 Link the mobile token revision and obtain approval for each proposed dependency or font asset before introducing it.
- [x] 1.3 Confirm readiness with the user and obtain explicit approval before starting RED.

## 2. RED

- [ ] 2.1 Write Vitest and Testing Library cases for CW-01 through CW-05 and the token integrity and regeneration checks. Add Playwright and axe coverage for keyboard interaction, state feedback and responsive layout.
- [ ] 2.2 Execute the narrowest tests and record assertion failures. Explain GREEN in Brazilian Portuguese and obtain explicit approval before proceeding.

RED evidence: Vitest ran 13 cases. One failed on the absent token snapshot and 12 on the absent workspace. These failures identify prerequisites, so the RED assertion checkpoint remains open. The cases later passed with the implemented workspace. Token generation and the scope of Playwright coverage are recorded in the verification evidence.

## 3. GREEN

- [x] 3.1 Implement the token snapshot, deterministic Tailwind projection, reusable catalog and base web composition. Use fixtures for states and breakpoints.
- [x] 3.2 Execute the narrow tests and record passes. Explain REFACTOR in Brazilian Portuguese and obtain explicit approval before proceeding.

GREEN evidence: the user approved REFACTOR after the GREEN handoff. The results and logs are retained in the workspace evidence folder.

## 4. REFACTOR

- [x] 4.1 Improve structure while preserving behavior and rerun the relevant tests.

REFACTOR evidence: The credit indicator uses one bounded percentage for visual width and ARIA, and the responsive views reuse the record action. Vitest and Chromium checks passed.

Final REFACTOR evidence: the shared credit indicator preserves the catalog output and its bounded progress value. Web formatting, typecheck, lint, tests, coverage, build, Playwright, strict OpenSpec and skill checks passed. The catalog audit documents partial variants, and further assistive-technology and publication evidence remains open. Logs and review artifacts are under `Intruções/F04-evidencias/refactor-final/` in the shared workspace.

Variant follow-up REFACTOR: the user explicitly approved GREEN and authorized this phase on 2026-11-29. Review of the approved behavior and implementation found no structure change needed within scope. The focused rerun passed 20 cases, including eight variant regressions. See the consolidation evidence directory, including `validacao-final/`. Remote CI, client feedback and archive remain open.

## 5. Consolidation

- [x] 5.1 Run format, verify, coverage, build and Playwright. Review synthetic wide and 390 px evidence, keyboard, sampled contrast, scaling and motion.
- [ ] 5.1.1 Complete manual assistive-technology verification.
- [x] 5.2 Validate this change with strict OpenSpec and prepare the change summary from the repository template. Link evidence, ADR and known limitations.
- [x] 5.3 Review the change and prepare the repository PR text for main with evidence, risks and rollback.
- [ ] 5.3.1 Obtain one approval and green remote CI.
- [ ] 5.4 Link the mobile PR and token revision, then check the submitted files and the merged web build for token/projection parity.
- [ ] 5.5 Sync the accepted delta and update the change index as applicable. Archive only after validation and explicit confirmation immediately before moving the change.

The local verification and PR text are recorded in the consolidation package. Acceptance items covering uncaptured references or device checks, PR approval, remote CI and post-merge steps remain open where applicable.

The requester approved the visual proposal and reported forwarding it for validation on 2026-11-29. Feedback is pending. The original team-edition offline HTML informed the visual presentation.

The web projection pins mobile commit `9e3e9e164cb6f9e8c64eea981e8f2fabc890fe61`. The snapshot matches the committed mobile JSON byte for byte and the local token check passes. The cross-PR link and merged-build parity check remain open.
