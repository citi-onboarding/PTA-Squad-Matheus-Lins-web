## Why

The customer record shows an available limit calculated from data synchronized
up to one hour earlier (US-002). Before closing an order the seller needs to
confirm the limit with the ERP at that moment and to know how old the data on
screen is, also when the ERP cannot answer (F03, US-003, RN-01, RN-15). Backend
PR #14 adds `POST /customers/:code/refresh` and the `lastUpdatedAt` field; this
change puts them on the record.

## What Changes

- The customer record shows "Dados de [data] às [hora]" from `lastUpdatedAt`.
- An "Atualizar" button refreshes the record from the ERP and then shows
  "Atualizado em [data] às [hora]" with the refreshed status, details, and
  credit.
- A failed refresh keeps the record on screen with "Não foi possível atualizar
  agora. Mostrando dados de [data e hora]".
- A refresh answered 403 or 404 replaces the record with the existing access or
  not-found message.
- The customer detail contract gains the required `lastUpdatedAt`.

### In scope

- The button, the data time, the failure message, and the record update.
- Layout at 390 px, 768 px, and 1280 px with design system components only.

### Out of scope

- Refreshing search results, products, or other customers.
- Automatic or periodic refresh.
- Changes to the search page, the header sync status, or order screens.
- New design system components.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customer-lookup`: the record shows when its data was last confirmed with the
  ERP and can be refreshed from the ERP. Its main spec does not exist yet (the
  `f04-customer-portal` change is not archived), so the requirements are added.

## Impact

- **Business:** the seller confirms the limit before an order and sees the data
  time when the ERP is down.
- **API contract:** uses `POST /customers/:code/refresh` and requires
  `lastUpdatedAt` on `GET /customers/:code`, both from backend PR #14. The
  portal must be released after that PR; with an older API the record would fail
  validation.
- **Security:** the request goes through the shared API client with the Bearer
  session (ADR 0005); a 401 returns to sign-in; the portal never calls the ERP
  (RN-14). Authorization stays in the API (RN-08).
- **UX and accessibility:** the button keeps its name while busy and blocks a
  second click; the failure message is announced as a status; touch targets of
  at least 44 px.
- **Documentation:** task, change summary.
