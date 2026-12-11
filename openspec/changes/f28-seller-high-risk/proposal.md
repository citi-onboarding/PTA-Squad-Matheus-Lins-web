## Why

A seller only sees a customer's churn risk by opening that customer's record
(F27). US-028 asks that the seller, on signing in, sees right away the
customers of their own portfolio at high risk and the main reason for each, so
the calls start with the customers most likely to stop buying. The backend
already serves the data (`GET /churn-risks`, task #24) and Sprint 3 closes on
2026-12-11; this is #40 of its release guide (F28, US-028, RN-08).

## What Changes

- A "Seus clientes em risco alto" block at the top of `/clientes`, the
  seller's home screen, above the customer search, for the seller only and
  whatever the search term is.
- Each customer with name and code, the "Alto" band badge, the main reason,
  and the calculation date; choosing it opens the customer record. Highest
  risk first, as the API returns it.
- At most 5 customers at first; with more, "Ver todos (N)" expands the list
  in the block and "Mostrar menos" collapses it.
- "Nenhum cliente da sua carteira está em risco alto." when the portfolio has
  a calculation but no high risk; no block when the portfolio has no
  calculation at all. The API answers both with an empty list, so the portal
  asks the `MEDIUM` and then the `LOW` band only when `HIGH` is empty
  (decision 2026-12-09).
- When a listing fails, a notice inside the block with "Tentar de novo"; the
  search keeps working.

**Out of scope:** a new route, field, or migration in the API; the block for
manager and finance (they have `/clientes-em-risco`); opening
`/clientes-em-risco` to the seller or linking to it; "Marcar contato" in the
block; medium and low risk customers in the block; the manager app.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `churn-risks`: adds the seller's high-risk block on the home screen (US-028,
  RN-08). The capability is introduced by `f27-churn-risks`, merged but not
  yet archived, so `openspec/specs/churn-risks/` does not exist yet; this
  change adds requirements only and must be archived after `f27-churn-risks`.

## Impact

- **Business:** the seller starts the day knowing which customers of their
  portfolio need a call and why, without opening each record.
- **Security:** no new secret or origin; the call goes to the backend API with
  the session's Bearer token. The block is only composed for the seller, and
  the API still restricts the listing to the seller's portfolio (RN-08) and
  stays the authority; the portal adds no filtering of its own.
- **API contract:** consumes the existing `GET /churn-risks?band=` with `HIGH`,
  `MEDIUM`, and `LOW`, validated with the F27 Zod schema. No backend change.
- **Code:** `src/features/churn-risks/` (new block component and view
  helpers); `src/features/customer-lookup/components/customer-search-page.tsx`
  (a slot above the search, no import of `churn-risks`);
  `src/app/routes/customer-routes.tsx` (composes the block for the seller).
- **Tests:** Vitest, Testing Library, and MSW with responses in the #24 shape;
  Playwright + axe for the block on `/clientes`.
- **Dependencies:** none new.
