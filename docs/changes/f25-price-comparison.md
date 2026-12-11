---
change_id: f25-price-comparison
date: 2026-12-11
status: in-progress
owners: [Eduardo Feliciano]
tags: [F25, US-025, RN-05, RN-13, document-triage]
related_adrs: [ADR-0003]
openspec_change: openspec/changes/f25-price-comparison/
---

# Compare PDF and ERP prices during order triage

## Objective

Task #37 gives sellers the comparison they need to explain differences between a customer PDF and the ERP list price before confirming a draft.

## Change made

The existing order review uses the responsive v2 DataTable with a conditional “Preço PDF / ERP” column. The portal validates the additive document detail fields and keeps the existing correction and confirmation flow.

## Resulting behavior

- Proposals with any printed price show the available amounts in BRL, including zero, alongside their respective units. Proposals with no printed prices omit the column and the notice.
- A nonzero difference receives a signed highlight only for recognized compatible units. Units are read like the Backend proposal reads them, ignoring casing, accents, spacing and punctuation, so a PDF unit of "Un." matches the ERP unit UN. For a PDF priced per metre and an ERP product priced per roll, both amounts remain visible without highlighting the raw arithmetic difference. Backend alerts remain visible as received.
- The official proposal total comes from `totalCents`. “Preços impressos no PDF não valem para o pedido” appears with the comparison. After confirmation, the draft and the confirmed triage detail omit the comparison.

## Impact

- The document-detail GET accepts the published Backend PR #44 shape and maps omissions from legacy responses to null. Existing values, including zero, retain their meaning. Customer selection retains its legacy response shape and validates additive fields when present.
- The v2 DataTable has an opt-in single-layout mode for editable controls. Other callers keep their existing layouts. There are no new routes, dependencies, environment variables, writes, or migrations.
- ADR evaluation: Not applicable. The additive parsing adapts to an existing Backend contract and the table option is a reversible UI integration. It does not introduce an architectural boundary, dependency, or new compatibility policy.

## Validations executed

| Command                                                                      | Observed result                                                                                   |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                                          | All matched files use Prettier code style!                                                        |
| `pnpm verify`                                                                | Test Files 76 passed (76). Tests 1137 passed (1137). Totals: 27 passed, 0 failed (27 items)       |
| `pnpm test:coverage`                                                         | Tests 1137 passed (1137). 95.69% statements, 93.17% branches, 96.88% functions, and 96.64% lines. |
| `pnpm build`                                                                 | ✓ built in 4.17s                                                                                  |
| `pnpm test:e2e`                                                              | 2 skipped. 136 passed (9.5m).                                                                     |
| `pnpm exec openspec validate f25-price-comparison --strict --no-interactive` | Change 'f25-price-comparison' is valid                                                            |

## Related artifacts

- [Task #37](../tasks/price-comparison/task.md), [proposal](../../openspec/changes/f25-price-comparison/proposal.md), [specification](../../openspec/changes/f25-price-comparison/specs/document-triage/spec.md), [design](../../openspec/changes/f25-price-comparison/design.md), and [tasks](../../openspec/changes/f25-price-comparison/tasks.md).
- [Red](../../openspec/changes/f25-price-comparison/evidence/red-results.md), [Green](../../openspec/changes/f25-price-comparison/evidence/green-results.md), and [Refactor and consolidation](../../openspec/changes/f25-price-comparison/evidence/refactor-results.md) evidence.
- [Desktop before](assets/f25-price-comparison/before-desktop.jpg), [desktop after](assets/f25-price-comparison/after-desktop.jpg), [mobile before](assets/f25-price-comparison/before-mobile.jpg), and [mobile after](assets/f25-price-comparison/after-mobile.jpg).
- [Backend PR #44](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-Backend/pull/44) and [ADR 0003](../adr/0003-midnight-radiance-2.md).

## Usage

Open a completed order PDF in Triagem and inspect the amounts under “Itens lidos”. Correct the items as needed before confirming and opening the draft.

## Implementation notes

The portal uses recognized denomination aliases only to decide whether the Backend's signed difference is displayable. It does not convert quantities or infer equivalence for missing or unknown units. The advisory printed total is decoded without displaying it. The review uses cards below 96 rem so the editable controls fit alongside the PDF. Task #20 is already available on develop. Its promotion to main remains a release dependency.
