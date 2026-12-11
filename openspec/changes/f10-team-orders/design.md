## Context

`MyOrdersPage` (`order-tracking`, F09) lists orders with `q` and `status`
filters kept in the address by `src/app`; the creator column reads "Criado
por". Role access gives `orders` to SELLER and MANAGER; the menu labels the
entry "Meus pedidos". The detail's shortcuts depend on `canEdit`, which the API
reports false for finance; "Novo pedido" already requires the `new-order` page,
which finance lacks.

## Goals / Non-Goals

**Goals:** one page for both views, the seller filter for the team view, and
finance read-only with no new guard needed.

**Non-Goals:** a separate route or page; administrator access.

## Decisions

### D1. One page with a `team` view

`MyOrdersPage` takes `team: boolean` (from the user's role in `src/app`): the
title "Pedidos da equipe", the "Vendedor" header for the creator column, and
the seller filter; otherwise it is today's page. Rejected: a second page that
duplicates filters, states, and the responsive table.

### D2. Seller filter from `GET /orders/sellers`

A query keyed by session loads the sellers; the filter is a v2 `Select` with
"Todos"; the choice lives in the address as `vendedor` and becomes
`sellerUserId` in the listing query key. If the sellers list fails, the filter
is hidden and the rest of the page keeps working.

### D3. Finance statuses after "Bloqueado por crédito"

The tracked statuses and labels insert `AWAITING_FINANCE` ("Aguardando
financeiro", warning), `APPROVED` ("Aprovado", info), and `REJECTED`
("Recusado", error) after `CREDIT_BLOCKED`, in the order of the flow. The open
cancellation PR (#28) adds "Cancelado" after "Erro de envio", so both merge
without overlapping lines.

### D4. Menu label by role

The menu entry for `/pedidos` reads "Pedidos da equipe" for the manager and
finance and "Meus pedidos" for sellers; role access adds FINANCE to `orders`.

## Risks / Trade-offs

- [Backend not deployed] → finance would get 403 and the manager only her own
  orders; deploy the backend change first.
