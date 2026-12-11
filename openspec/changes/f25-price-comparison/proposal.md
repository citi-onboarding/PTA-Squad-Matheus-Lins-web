## Why

Task #37 (F25, US-025) lets sellers explain price changes found during PDF triage. The ERP table price remains official under RN-05 and displayed amounts follow RN-13.

## What Changes

- Add a conditional PDF / ERP price column to the existing order review, with the respective units, signed comparable differences and a printed-price notice.
- Consume the additive Backend #44 fields from the existing detail response and keep the comparison limited to the pre-confirmation review.
- Scope excludes a visible PDF total, new routes, backend work, unit conversion or comparability in the portal (the API computes both and the review only displays the conversion), and changes to draft pricing or submission.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `document-triage`: Extend the order review introduced by the active F18 change with advisory PDF / ERP prices.

## Impact

- Business: Sellers can communicate the price difference while the ERP remains authoritative.
- API: Consume nullable additive detail fields and retain compatibility with earlier responses. The existing confirmation request is unchanged.
- Security: Existing API authorization and human confirmation apply. No new integration or credentials.
- Dependencies: The Task #20 review from develop and the Task #31 Midnight Radiance 2 components.
