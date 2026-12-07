## Purpose

Lets sellers and managers follow their orders in the portal: the list with
filters, the detail with items and status history, and the customer's portal
orders in the customer record (F09, US-009, EP-04, RN-08, RN-12, RN-13).

## ADDED Requirements

### Requirement: Sellers and managers open Meus pedidos

The menu MUST offer "Meus pedidos" to sellers and managers and MUST NOT offer
it to finance or administrators. Opening `/pedidos` SHALL list the orders the
API returns, in the order returned (newest first), each with customer legal
name and code, creation date, total in reais, status label, ERP number, and
creator name. A click anywhere on an order's row or card SHALL open its detail
through the row's one "Ver pedido" link. A missing ERP number SHALL read as "—"
with the accessible name "sem número do ERP". Finance and administrators opening `/pedidos` MUST see the
access-denied page. Opening Meus pedidos, an order detail, or a customer record
SHALL ask the API again, so an order changed elsewhere, such as on the order
screen, shows its current state.

#### Scenario: Seller sees own and portfolio orders

- **WHEN** a seller opens Meus pedidos and the API returns an order she created and an order the manager created for her portfolio
- **THEN** both orders appear in the returned order with customer, date, total in reais, status label, ERP number, and creator, and the second shows the manager as creator

#### Scenario: Open an order from anywhere on its row

- **WHEN** the seller clicks the total of an order's row at 1280 px, or of its card at 390 px
- **THEN** the order detail opens, and the row or card still has a single link

#### Scenario: Menu entry by role

- **WHEN** a seller, a manager, finance, or an administrator opens the portal
- **THEN** the menu shows "Meus pedidos" only to the seller and the manager

#### Scenario: Return after the order changed

- **WHEN** the seller opens an order detail from Meus pedidos, the order is sent elsewhere, and she returns to Meus pedidos and to the detail
- **THEN** both show the order as "Enviado ao ERP" and the detail no longer offers "Continuar montando"

#### Scenario: Finance cannot open the list

- **WHEN** finance opens `/pedidos`
- **THEN** the access-denied page appears and no order request is made

#### Scenario: Order without an ERP number

- **WHEN** a listed order has no ERP number
- **THEN** its ERP number reads "—" with the accessible name "sem número do ERP"

### Requirement: The list filters by customer text and status

Meus pedidos MUST offer a labelled text filter by customer name or code and a
labelled status filter with "Todos" and the five statuses. Applying a filter
SHALL request only matching orders and keep the filter in the address, so a
reload or a shared link shows the same result. The text SHALL be trimmed and
limited to 100 characters, whether typed or read from the address; a text that
is blank after trimming SHALL NOT be sent. Submitting the text filter SHALL apply it at once,
without waiting for the typing pause.

#### Scenario: Filter by part of the customer name

- **WHEN** the seller types part of a customer's name in the text filter
- **THEN** the list requests that text and shows only the matching orders, and the address carries it

#### Scenario: Filter by status

- **WHEN** the seller picks "Bloqueado por crédito" in the status filter
- **THEN** the list requests CREDIT_BLOCKED orders only, and the address carries it

#### Scenario: Untrimmed or long text in the address

- **WHEN** the seller opens `/pedidos` with a text of spaces around "eletro", with only spaces, or with 120 characters
- **THEN** the list requests "eletro", no text, or the first 100 characters respectively

#### Scenario: Submit the text filter

- **WHEN** the seller types a customer code and presses Enter in the text filter
- **THEN** the list requests that text at once and the address carries it

#### Scenario: Filters from the address

- **WHEN** the seller opens `/pedidos?q=eletro&status=SUBMIT_ERROR`
- **THEN** both filters show those values and the list requests them

### Requirement: The list explains empty, loading, and failure states

Meus pedidos MUST distinguish loading, an empty list without filters ("Você
ainda não tem pedidos"), no match with filters ("Nenhum pedido encontrado para
esses filtros"), and a failure with a retry action.

#### Scenario: No orders yet

- **WHEN** a seller with no orders opens Meus pedidos
- **THEN** "Você ainda não tem pedidos" appears

#### Scenario: No match for the filters

- **WHEN** the filters match no order
- **THEN** "Nenhum pedido encontrado para esses filtros" appears and the filters stay usable

#### Scenario: Loading failure

- **WHEN** the list request fails with a server error
- **THEN** "Não foi possível carregar os pedidos." appears with "Tentar de novo", which repeats the request

### Requirement: Order statuses use their portal labels

Order statuses MUST read Rascunho (DRAFT), Bloqueado por crédito
(CREDIT_BLOCKED), Enviando (SUBMITTING), Enviado ao ERP (SENT_TO_ERP), and Erro
de envio (SUBMIT_ERROR), each as a text label with the DESIGN.md variant, never
color alone.

#### Scenario: Every status label

- **WHEN** orders in each of the five statuses are listed
- **THEN** each shows its pt-BR label

### Requirement: The order detail shows items, source, creator, and history

Opening an order from the list or the customer record SHALL show its number,
customer, status, total in reais, ERP number, source ("Portal" or "PDF"),
creator, creation date, items with description, quantity, unit, unit price,
and subtotal, and the history oldest first with from, to, date and time in
America/Recife, who, and note. A history entry without a user SHALL read
"Sistema". The detail MUST show "Pedido não encontrado" for 404 or an address
id that is not a positive whole number (without a request), "Você não tem
acesso a este pedido" for 403, and a retryable error for other failures. A
history failure SHALL show a retryable error in the history while the summary
and items stay visible.

#### Scenario: Detail with items and history

- **WHEN** the seller opens an order with two items and three history entries
- **THEN** the items show quantity and unit, and the history shows each change with from, to, date and time, who, and the note when present

#### Scenario: History entry without a user

- **WHEN** a history entry has no user
- **THEN** it reads "Sistema" as who changed it

#### Scenario: History fails to load

- **WHEN** the detail loads but the history request fails
- **THEN** the history reads "Não foi possível carregar o histórico." with "Tentar de novo", the summary and items stay, and retrying shows the history

#### Scenario: Access denied and unknown order

- **WHEN** the detail request answers 403, or answers 404, or the address id is "abc"
- **THEN** respectively "Você não tem acesso a este pedido", "Pedido não encontrado", or "Pedido não encontrado" without any request appears

### Requirement: Shortcuts appear only for who may edit

The detail SHALL show "Continuar montando" for a DRAFT or CREDIT_BLOCKED order
and "Tentar de novo" for a SUBMIT_ERROR order only when the API reports that the
user may edit it. Both MUST open the order screen `/pedidos/:id`. Other statuses,
and orders the user may not edit, MUST show neither, leaving the order read-only.
The order screen `/pedidos/:id` MUST also open read-only, without the editor,
when the API reports that the user may not edit the order.

#### Scenario: Owner continues a draft

- **WHEN** the seller opens her DRAFT order and the API reports she may edit it
- **THEN** "Continuar montando" appears and opens `/pedidos/:id`

#### Scenario: Owner retries a failed submission

- **WHEN** the seller opens her SUBMIT_ERROR order and the API reports she may edit it
- **THEN** "Tentar de novo" appears and opens `/pedidos/:id`

#### Scenario: Manager's order is read-only for the seller

- **WHEN** Patrícia opens a DRAFT order the manager created for her portfolio and the API reports she may not edit it
- **THEN** neither "Continuar montando" nor "Tentar de novo" appears, and the manager is shown as creator

#### Scenario: Manager's order opened by address is read-only

- **WHEN** Patrícia opens `/pedidos/:id` of a DRAFT order the manager created for her portfolio and the API reports she may not edit it
- **THEN** the order screen shows that only the creator or the management may change it, with no product search or quantity field, and links to the order detail

#### Scenario: Sent order has no shortcut

- **WHEN** the seller opens her SENT_TO_ERP order
- **THEN** no shortcut appears

### Requirement: The customer record lists the customer's portal orders

The customer record of sellers and managers SHALL show "Pedidos deste cliente
no portal" with the orders the API returns for that customer: number, date,
status label, total in reais, and creator, each opening the order detail. With no
orders it SHALL read "Nenhum pedido deste cliente no portal". The block MUST
NOT appear for finance. A failure in the block MUST NOT hide the rest of the
record and SHALL offer a retry inside the block.

#### Scenario: Record with portal orders

- **WHEN** a seller opens a customer record and the API returns two orders for that customer
- **THEN** the block lists both with number, date, status, and total, and choosing one opens its detail

#### Scenario: Manager-created order in the record

- **WHEN** Patrícia opens the record of a customer of her portfolio with an order the manager created
- **THEN** the block lists that order with the manager as creator

#### Scenario: Record without portal orders

- **WHEN** the API returns no order for the customer
- **THEN** the block reads "Nenhum pedido deste cliente no portal"

#### Scenario: Block fails to load

- **WHEN** the order request of the block fails
- **THEN** the block reads "Não foi possível carregar os pedidos." with "Tentar de novo", the record stays, and retrying lists the orders

#### Scenario: Finance record has no block

- **WHEN** finance opens a customer record
- **THEN** the block does not appear and no order request is made

### Requirement: The order screens fit every width

Meus pedidos, the detail, and the record block MUST work at 390, 768, 1024,
and 1280 px without horizontal scrolling or cut text, with touch targets of at
least 44 px, keyboard-only operation, and labelled controls; at narrow widths
tabular orders become labelled cards that keep every field and action.

#### Scenario: Layout at 390, 768, 1024, and 1280 px

- **WHEN** Meus pedidos and the detail open at 390, 768, 1024, and 1280 px
- **THEN** the page has no horizontal scroll and every order field and action stays available
- **AND** Meus pedidos shows the orders as cards below 1280 px, because its seven columns and the action do not fit beside the portal menu at 1024 px

#### Scenario: Accessibility check

- **WHEN** the automated accessibility check runs on Meus pedidos and the detail
- **THEN** it reports no violations
