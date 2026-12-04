---
change_id: fix-customer-row-link
date: 2026-12-03
status: in-progress
owners: [Matheus Lins]
tags: [f04, us-004, customer-lookup, design-system, bugfix]
related_adrs: []
openspec_change: openspec/changes/fix-customer-row-link/
---

# A click anywhere on a customer result row opens the record

## Objective

On a wide screen the results table highlighted the whole row on hover, but only the legal name opened the record, so a click elsewhere on the row did nothing (F04, US-004). Found while testing the new order screen of PR #9. The 390 px cards already opened the record from anywhere.

## Change made

- `src/features/customer-lookup/components/customer-results.tsx`: the result row is the positioning context (`relative`) and the legal-name link draws an `::after` over the whole row (`after:absolute after:inset-0`). CSS only (design D1).
- `DESIGN.md` "Responsive table/list": a row that opens a record is clickable on its whole area through its own single link, never through a click handler on the row.

## Resulting behavior

- On a wide screen, a click on any cell of a result row opens `/clientes/:code`.
- Each row still has one link, named by the legal name: one Tab stop, the same screen-reader announcement, and Ctrl+click or middle click open the record in a new tab.
- The 390 px cards are unchanged.

## Impact

- No API, route, or data change. Only the customer results table of `/clientes`.
- The `customer-lookup` requirement "A result opens the customer record" is modified; it lives in the unarchived change `f04-customer-portal`, so this change is archived after it.

## Validations executed

- `pnpm exec openspec validate fix-customer-row-link --strict`: `Change 'fix-customer-row-link' is valid`.
- Red: `pnpm exec playwright test e2e/customer-portal.spec.ts -g "whole result row"` `1 failed`: `expect(page).toHaveURL(/\/clientes\/C0016$/)` received `http://127.0.0.1:4173/clientes`; the one-link and accessible-name assertions before the click passed.
- Green: the same command `1 passed`.
- Refactor: no refactoring was needed.
- `pnpm format:check`: `All matched files use Prettier code style!`
- `pnpm verify`: `Tests 211 passed (211)`, `Totals: 6 passed, 0 failed (6 items)`.
- `pnpm test:coverage`: `Tests 211 passed (211)`; `All files | 97.33 | 95.53 | 97.32 | 98.47`.
- `pnpm build`: exit 0.
- `pnpm test:e2e`: `23 passed`.
- After merging `main` with `f05-order-builder` (PR #9): `pnpm format:check` clean; `pnpm verify` `Tests 303 passed (303)`, `Totals: 7 passed, 0 failed (7 items)`; `pnpm test:coverage` `All files | 97.63 | 96.02 | 97.56 | 98.71`; `pnpm build` exit 0; `pnpm test:e2e` `29 passed`.

## Related artifacts

- Proposal: `openspec/changes/fix-customer-row-link/proposal.md`
- Spec: `openspec/changes/fix-customer-row-link/specs/customer-lookup/spec.md`
- Design: `openspec/changes/fix-customer-row-link/design.md`
- Tasks: `openspec/changes/fix-customer-row-link/tasks.md`
- ADR: Not applicable. A local, reversible CSS change with no new dependency or cross-cutting decision; the pattern is recorded in `DESIGN.md`.

## Usage

Not applicable: the behavior applies to the existing `/clientes` results table.

## Implementation notes

- jsdom has no layout, so a click on another cell cannot reach the stretched link in a component test; the scenario is covered by Playwright, which clicks the cell's centre with the mouse (`locator.click()` refuses because the link covers the cell, which is the intended effect).
- A future interactive control inside a row must be raised above the stretched link (`relative z-10`).
