## 1. SDD

- [x] 1.1 Check the PRD, prototype, Task #20 and #31 integration, and the Backend #44 contract.
- [x] 1.2 Write the Task #37 brief and the document-triage proposal, delta and design.
- [x] 1.3 Obtain explicit confirmation to start Red.

## 2. Red

- [x] 2.1 Add document endpoint tests for the four additive keys, explicit nulls, legacy omissions, zero, and invalid values.
- [x] 2.2 Extend the routed triage tests with HTTP fixtures for positive, negative and equal differences, zero versus null, mixed and unpriced documents, unlinked items, different and unknown units, preserved alerts, BRL, the official total and the exact notice.
- [x] 2.3 Extend confirmation coverage to verify unchanged correction and draft submission, ERP draft pricing and no comparison after navigation or on revisit.
- [x] 2.4 Extend Playwright and axe coverage for the 390 px keyboard flow, visible focus, labels, responsive layout and absence of horizontal overflow.
- [x] 2.5 Run the narrowest affected checks and record assertion failures for new behavior and baseline results for existing behavior. See [Red results](evidence/red-results.md).
- [x] 2.6 Obtain explicit confirmation to start Green.

## 3. Green

- [x] 3.1 Decode additive response fields at the existing endpoint boundary.
- [x] 3.2 Add the conditional price comparison to the existing responsive review with the ERP total, notice and unit rules.
- [x] 3.3 Rerun the Red and regression checks. See [Green results](evidence/green-results.md).
- [x] 3.4 Obtain explicit confirmation to start Refactor.

## 4. Refactor

- [x] 4.1 Simplify the changed code where supported by the tests and record the passing regression checks.

## 5. Consolidation

- [x] 5.1 Run format, verification (including typecheck, lint, unit tests and strict OpenSpec validation), coverage, build and E2E gates. Record the results.
- [x] 5.2 Record the completed change and ADR evaluation.
- [ ] 5.3 Verify Task #20 integration into main before release.
