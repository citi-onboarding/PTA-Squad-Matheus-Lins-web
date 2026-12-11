# Green results

Task #37 (F25, US-025, RN-05, RN-13).

## Contract and review

The document schema validates the additive price fields. The GET decoder normalizes legacy omissions to null, while the customer-choice response keeps its legacy shape and accepts the same additive fields when present.

The existing review uses the v2 DataTable in a single interactive layout at a time. It uses labelled cards below the 96 rem breakpoint so review controls fit alongside the document. Price differences use the provided signed amount for recognized same-denomination labels. ERP proposal and draft pricing, backend alerts, and human confirmation retain their existing semantics.

## F25 and regression runs

```text
$ pnpm exec vitest run src/features/document-triage/__tests__/document-triage-api.test.ts src/app/document-triage.test.tsx -t F25
 Test Files  2 passed (2)
      Tests  21 passed | 104 skipped (125)

$ pnpm exec vitest run src/app/document-triage.test.tsx src/features/document-triage/__tests__ -t '^(?!.*F25)'
 Test Files  7 passed (7)
      Tests  243 passed | 21 skipped (264)

$ pnpm exec vitest run src/shared/components/__tests__/midnight-radiance-2.test.tsx src/shared/components/__tests__/order-tracking-design-system.test.tsx
 Test Files  2 passed (2)
      Tests  25 passed (25)

$ pnpm exec playwright test e2e/document-triage.spec.ts --reporter=list
  5 passed (52.3s)
```

The Chromium run started the built portal and covered a priced proposal at 390 and 1920 px. The test used real Tab and Enter navigation, checked focus, page width and axe, submitted corrections, and verified the ERP total in the draft and the absence of the comparison after revisiting the confirmed document. Red assertions and timeouts were unchanged.
