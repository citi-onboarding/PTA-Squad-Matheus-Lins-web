# Red results

Task #37 (F25, US-025, RN-05, RN-13), base `a0561a9377a7a6fbf157ba2a8b9cea679b909b3a`.

## Baseline before adding F25 tests

```text
$ pnpm exec vitest run src/app/document-triage.test.tsx src/features/document-triage/__tests__
 Test Files  7 passed (7)
      Tests  243 passed (243)

$ pnpm exec playwright test e2e/document-triage.spec.ts --reporter=list
  3 passed (34.5s)
```

## F25 tests

```text
$ pnpm exec vitest run src/features/document-triage/__tests__/document-triage-api.test.ts src/app/document-triage.test.tsx -t F25
AssertionError: expected { customerCode: 'C0016', …(3) } to have property "printedTotalCents" with value null
TestingLibraryElementError: Unable to find an element with the text: Preço PDF / ERP.
 Test Files  2 failed (2)
      Tests  20 failed | 1 passed | 104 skipped (125)

$ pnpm exec playwright test e2e/document-triage.spec.ts --reporter=list
Locator: getByText('Preços impressos no PDF não valem para o pedido', { exact: true })
  2 failed
  3 passed (52.5s)
```

The endpoint strips the additive keys and accepts malformed values without validating those keys. The triage lacks the comparison, its signed differences and its notice, and the confirmed triage still displays the old printed-price lines. The unpriced-proposal test already passes.

Chromium verified Tab navigation and visible input focus, absence of horizontal overflow and axe before continuing through the expected comparison failures. Both F25 scenarios submitted the same corrected item payload, opened the draft with the ERP total, and revisited the confirmed document. The three existing triage scenarios passed at 390, 768 and 1280 px.

## Existing tests after adding F25 tests

```text
$ pnpm exec vitest run src/app/document-triage.test.tsx src/features/document-triage/__tests__ -t '^(?!.*F25)'
 Test Files  7 passed (7)
      Tests  243 passed | 21 skipped (264)
```

The responses came from synthetic HTTP fixtures. No production code changed.
