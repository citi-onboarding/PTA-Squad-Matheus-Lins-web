---
title: Compare PDF and ERP prices during order triage
date: 2026-12-11
owners: [Eduardo Feliciano]
tags: [F25, US-025, RN-05, RN-13, document-triage]
related_specs:
  - openspec/changes/f25-price-comparison/specs/document-triage/spec.md
related_adrs: [ADR-0003]
---

# Compare PDF and ERP prices during order triage

## Objective

Task #37, Sprint 3, Could, 3 points, due 2026-12-11. Help sellers explain price changes to customers before confirming a PDF proposal as a draft.

## Scope

### Included

- Conditional “Preço PDF / ERP” column within “Itens lidos” on the existing Task #20 order review.
- Advisory prices, units and signed differences, with the ERP total and the printed-price notice.
- The additive document detail contract and responsive review using Task #31 components.

### Out of scope / Non-goals

- New screens or routes, backend changes, unit conversion, changes to order pricing or confirmation, or a visual PDF total.
- Production calls, ERP calls, and real model calls.

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | In an order proposal, Backend #44 returns nullable `printedUnit` (string), `printedPriceInErpUnitCents`, `metresPerRoll`, `erpPriceCents` and `priceDifferenceCents` (integers) per item, with the difference taken in the ERP unit and nullable `printedTotalCents` (integer cents) per proposal. Legacy responses may omit the new fields. Existing `printedPriceCents`, ERP `unit`, ERP `totalCents`, and `PRICE_DIFFERS`, now raised exactly when the difference is nonzero, keep their meanings. |
| Uniqueness | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Listing    | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Update     | Existing draft confirmation continues to send product codes and quantities only.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Deletion   | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Errors     | Existing document and confirmation errors apply. Present F25 fields of invalid types fail document response validation.                                                                                                                                                                                                                                                                                                                                                                               |

## Acceptance criteria

- [ ] Given any printed price, including zero, when the proposal is displayed, then the comparison appears with available BRL prices for each item, including ERP-only and unlinked PDF-only rows.
- [ ] Given a proposal with all printed prices missing, when it is displayed, then the comparison is hidden.
- [ ] Given a nonzero difference from the API, when the proposal is displayed, then a signed BRL difference is highlighted. A zero or null difference has no highlight.
- [ ] Given a price per metre converted by the API to a price per roll, when the row is displayed, then it shows the printed price, its conversion with the roll length, the ERP price and the difference per roll. Given units the API cannot compare, both prices and units appear without a difference. Backend alerts remain visible as provided (PM decision of 2026-12-11).
- [ ] Given a visible comparison, when reviewing the proposal, then its ERP total remains official and “Preços impressos no PDF não valem para o pedido” is visible.
- [ ] Given successful draft confirmation, when the draft opens or the triage detail is revisited, then the comparison is absent and existing confirmation behavior is preserved.
- [ ] Given a 390 px viewport and keyboard navigation, when reviewing items, then labelled prices and actions remain accessible without horizontal scrolling.

## Technical constraints

- Validate at the existing Zod endpoint boundary and use the shared BRL formatter and Midnight Radiance 2 controls.
- Use Vitest, Testing Library, HTTP-only mocks and Playwright with axe.
- Reuse the existing human review architecture. No new dependency.

## Context and references

- PRD US-025, RN-05 and RN-13. Official prototype, order triage “Itens lidos”.
- Task #20 ([Web PR #21](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-web/pull/21)) is in develop, with main integration pending at preparation.
- Task #31 ([Web PR #16](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-web/pull/16)) is in main and develop. See DESIGN.md and ADR 0003.
- [Backend PR #44](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-Backend/pull/44) and its [pinned contract](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-Backend/blob/ef9de4508f2753b6fe3851a39086181c66d62ad7/docs/changes/f25-price-comparison.md).

## Pending decisions

None.
