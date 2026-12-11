## Why

F10 / US-010 (task #36; PRD §4.2, RN-08). The backend change `f10-team-orders`
gives the manager and finance every order and a seller filter. The portal still
shows the manager "Meus pedidos" (only her own) and keeps finance out of the
order list.

## What Changes

- "Pedidos da equipe" in the menu for the manager and finance, on `/pedidos`;
  sellers keep "Meus pedidos".
- For the manager and finance: a "Vendedor" column and filter (from
  `GET /orders/sellers`), kept in the address as `vendedor`.
- The status filter and labels gain "Aguardando financeiro", "Aprovado", and
  "Recusado"; DESIGN.md gains the two new rows.
- Finance reads the list and the detail without any action to build, edit, or
  send.

Out of scope: administrator access, actions from the list, export.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `order-tracking`: the team view for the manager and finance (ADDED
  requirements; capability introduced by `f09-order-tracking`, archive after
  it).

## Impact

- Business: the manager follows the team; finance sees every order (US-010).
- Security: the API decides what each role lists; the screen only shows it.
- API contract: consumes `sellerUserId` and `GET /orders/sellers` (backend
  `f10-team-orders`); depends on it being deployed.
- Code: `order-tracking` (page, filter, labels, sellers query), `auth`
  role access, `src/app` menu and route, DESIGN.md.
