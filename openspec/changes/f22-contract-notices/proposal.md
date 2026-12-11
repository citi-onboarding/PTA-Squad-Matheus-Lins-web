## Why

The manager only sees a contract's notice state on `/contratos` (#21). Task #39
(F22, US-022, RN-11) shows her, on entering the portal, how many contracts need
a renewal notice. It also lets her mark each notice as handled, so the portal
records who handled it and when.

## What Changes

- A banner "X contratos precisam de aviso" on every internal page, for the
  manager only. It links to `/contratos/avisos` and is absent when the queue is
  empty.
- The page `/contratos/avisos`:
  - customer, number, notice deadline and state, by the closest deadline;
  - "Marcar como tratado" with an optional note of up to 500 characters;
  - a confirmation with the manager's name and the date;
  - loading, empty, error and access-denied states.
- It reads `GET /contract-notices` and sends
  `POST /contract-notices/:contractId/handled` (paired backend change
  `f22-contract-notices`).
- Not included:
  - the app (#43);
  - expired contracts;
  - e-mail or push;
  - a history of handled notices;
  - changes to `/contratos`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contracts`: adds the notice banner, the notices page and the handling (as
  ADDED requirements). The capability is introduced by `f21-contracts`, which
  is not archived yet; this change archives after it.

## Impact

- **Business:** the manager no longer has to remember to filter the contract
  list.
- **Security:** manager only in the portal (RN-08). The API enforces the same
  rule; another role sees "Você não tem acesso a esta página" and never
  requests the queue.
- **API contract:** consumes the two new backend routes, validated with Zod;
  no other request changes.
- **Navigation:** one new route, `/contratos/avisos`. The banner sits with the
  ERP-down banner at the top of the content.
