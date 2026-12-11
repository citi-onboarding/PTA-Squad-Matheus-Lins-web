## ADDED Requirements

### Requirement: The manager and finance see Pedidos da equipe

The manager and finance SHALL find "Pedidos da equipe" in the menu at
`/pedidos`, listing every order newest first with a "Vendedor" column (the
creator) and a "Vendedor" filter built from the sellers that have orders, kept
in the address and combinable with the customer and status filters. Sellers
SHALL keep "Meus pedidos" without the seller column filter. The status filter
SHALL offer "Aguardando financeiro", "Aprovado", and "Recusado" right after
"Bloqueado por crédito". The page SHALL work at 390 px without horizontal
scroll, showing cards.

#### Scenario: Manager sees the team

- **WHEN** the manager opens Pedidos da equipe with orders of three sellers
- **THEN** every order is listed newest first with its seller in the Vendedor column

#### Scenario: Filter by seller

- **WHEN** the manager chooses a seller in the Vendedor filter
- **THEN** the listing asks for that `sellerUserId` and the address keeps it, together with the customer and status filters

#### Scenario: Seller keeps Meus pedidos

- **WHEN** a seller opens `/pedidos`
- **THEN** the page reads "Meus pedidos" and no Vendedor filter is shown

#### Scenario: Finance statuses in the filter

- **WHEN** the manager opens the status filter
- **THEN** it offers "Aguardando financeiro", "Aprovado", and "Recusado" right after "Bloqueado por crédito"

#### Scenario: Narrow screen

- **WHEN** the manager uses Pedidos da equipe at 390 px by keyboard
- **THEN** the orders show as cards without horizontal scroll and the page has no axe violations

### Requirement: Finance reads orders without acting on them

Finance SHALL open Pedidos da equipe and an order's detail, and SHALL NOT see
"Novo pedido", "Continuar montando", or "Tentar de novo". Like the manager, finance
SHALL see the customer's portal orders in the customer record (PRD §4.2:
finance sees all customers and orders).

#### Scenario: Finance opens an order

- **WHEN** finance opens Pedidos da equipe and then a seller's draft order
- **THEN** the detail shows the order without any action to build, edit, or send

#### Scenario: Finance sees the customer's portal orders

- **WHEN** finance opens a customer record
- **THEN** the block "Pedidos deste cliente no portal" lists that customer's orders
