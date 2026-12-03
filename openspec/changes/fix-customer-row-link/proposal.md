## Why

On a wide screen the customer results table highlights the whole row on hover, but only the legal name opens the record (F04, US-004). Sellers click the row, nothing happens, and they think the portal is stuck. On 390 px the whole card already opens the record, so the two layouts behave differently.

## What Changes

- On a wide screen, a pointer click anywhere on a result row opens `/clientes/:code`, as the card already does on a phone.
- The legal name stays the only link of the row: one Tab stop per row, the same accessible name, and Ctrl+click or middle click still open the record in a new tab.
- DESIGN.md "Responsive table/list" records the pattern: a row that opens a record is clickable on its whole area through its own link.

In scope: the customer results table of `/clientes`.

Out of scope: the card layout (already clickable), the record page, other tables, and any API change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customer-lookup`: the requirement "A result opens the customer record" gains the whole-row behavior on a wide screen. The requirement is still in the unarchived change `f04-customer-portal`.

## Impact

- Code: `src/features/customer-lookup/components/customer-results.tsx` (CSS only) and `DESIGN.md`.
- Business: fewer misclicks while looking up a customer before an order (US-004, US-005). No business rule changes.
- Security and privacy: none; the same route and the same data.
- API contract: none.
- Archive order: after `f04-customer-portal`.
