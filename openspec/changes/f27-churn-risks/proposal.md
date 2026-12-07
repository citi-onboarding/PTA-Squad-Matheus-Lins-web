## Why

The churn model now scores every active customer, and the backend serves the
results (backend change `f27-churn-risks`, task #24), but the portal shows
none of it. A manager cannot see which customers are at risk or which seller to
chase, and a seller opening a customer record does not see its risk (F27,
US-027, and the risk criterion of US-004). Sprint 3 closes on 2026-12-11 and
this screen is #26 of its release guide.

## What Changes

- New page "Clientes em risco" at `/clientes-em-risco` for manager and
  finance, with a menu entry for those roles: customer, seller, band, main
  reason, last purchase, revenue of the last 12 months, and last contact;
  highest risk first; a band selector ("Alto e médio" by default, "Alto",
  "Médio", "Baixo") and seller and segment filters whose options come from the
  loaded customers; a table that turns into cards on narrow screens.
- "Marcar contato" with an optional note of up to 500 characters: for the
  manager on each list item, and for the seller in the customer record. After
  a contact in the list, the item shows its date and who recorded it; after a
  contact in the record, a confirmation shows its date and time.
- Risk block in the customer record with band, main reason, and calculation
  date, for any band; no block when the customer has no calculation. It
  replaces nothing in the record and adds no field to its other sections.
- A seller who opens `/clientes-em-risco` sees "Você não tem acesso a esta
  página".
- The customer detail contract read by the portal gains the nullable
  `churnRisk` field the backend already sends. Additive; no breaking change.

**Out of scope:** customers at risk on the seller's home screen (F28); any
API change (no endpoint for filter options, no last contact in the customer
detail); showing the probability; editing or deleting contacts; pagination;
the last contact or a contact history in the record; "Marcar contato" for
finance or for the manager in the record; the churn model itself (#25, #26).

## Capabilities

### New Capabilities

- `churn-risks`: the "Clientes em risco" page, its filters, recording a
  contact from the list and from the customer record, and the risk block in the
  customer record (US-004, US-027, RN-08, RN-13).

### Modified Capabilities

None. `openspec/specs/` holds no published spec yet; the customer record only
hosts the new block, composed by the application, and its own requirements do
not change.

## Impact

- **Business:** the manager sees who is at risk and which seller to chase,
  and sellers record the calls they make, so the follow-up is visible.
- **Security:** no new secret or origin; calls go to the backend API with the
  session's Bearer token. The page and the actions are hidden from roles the
  task does not grant them; the API still enforces the portfolio and roles
  (RN-08) and stays the authority.
- **API contract:** consumes `GET /churn-risks`, `POST
/churn-risks/{customerCode}/contacts`, and the `churnRisk` field of `GET
/customers/{code}` and `POST /customers/{code}/refresh`, as published in the
  backend `openapi.json`; every response validated with Zod. No backend change.
- **Code:** new `src/features/churn-risks/`; `src/features/auth/lib/role-access.ts`
  (new page), `src/app/router.tsx`, `src/app/portal/portal-menu.tsx`,
  `src/app/routes/customer-routes.tsx` (composition of the block);
  `src/features/customer-lookup` (schema field and a slot for the block);
  shared design-system additions if a control is missing (for example a
  multi-line text field), documented in `DESIGN.md`.
- **Tests:** Vitest, Testing Library, and MSW with responses in the #24 shape;
  Playwright + axe for the new route and the record block.
- **Dependencies:** none new.
