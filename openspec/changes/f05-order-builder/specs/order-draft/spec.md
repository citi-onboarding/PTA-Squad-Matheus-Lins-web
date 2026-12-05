## Purpose

Let a seller build an order draft for a customer on the portal's new order
screen, always seeing the total against the available limit and the limit block
(US-005, US-006, RN-01 to RN-06).

## ADDED Requirements

### Requirement: Novo pedido opens the seller's open order for the customer

Opening `/pedidos/novo?cliente=<code>` SHALL ask the API for the seller's order
for that customer. The API creates a draft, or returns the open DRAFT or
CREDIT_BLOCKED order. The portal SHALL then show that order at `/pedidos/<id>`,
and opening that address again SHALL show the same order with its saved items.
The screen SHALL show the title "Novo pedido" with the customer's name and code.
While the name loads, the screen SHALL show "Carregando cliente…" with the code;
when it cannot be read, the screen SHALL show the code with "Não foi possível
carregar o nome do cliente." and the order SHALL stay usable. A seller who leaves
`/pedidos/novo` before the order opens SHALL NOT be moved to it afterwards.
Without a customer, the page SHALL ask the seller to choose one. When the API
refuses, the page SHALL explain why:

- 422: "Este cliente não está ativo: novos pedidos não são permitidos."
- 403: "Você não tem acesso a este cliente".
- 404: "Cliente não encontrado".

An order that is no longer DRAFT or CREDIT_BLOCKED SHALL be shown as not
editable. Opening an order at `/pedidos/<id>` that the API answers 403 or 404
SHALL show "Você não tem acesso a este pedido" or "Pedido não encontrado". An
address `/pedidos/<id>` whose id is not a positive whole number (for example
`abc` or `0`) SHALL show "Pedido não encontrado" without asking the API.

When opening fails for another reason, such as a server error or the network,
the page SHALL show "Não foi possível abrir o pedido." for a customer, or "Não
foi possível carregar o pedido." for an order, with "Tentar de novo", which asks
the API again.

#### Scenario: Opening fails and is retried

- **WHEN** a seller opens `/pedidos/novo?cliente=C0016`, the API answers 500, and the seller activates "Tentar de novo" and the API answers 201 with draft #42
- **THEN** the page first shows "Não foi possível abrir o pedido." and then the address becomes `/pedidos/42` with the order screen

#### Scenario: Loading fails and is retried

- **WHEN** a seller opens `/pedidos/42`, the API answers 500, and the seller activates "Tentar de novo" and the API answers the order
- **THEN** the page first shows "Não foi possível carregar o pedido." and then the order screen

#### Scenario: Customer name loading or unavailable

- **WHEN** a seller opens draft #42 of C0016 and the customer's name is still loading, and then cannot be read
- **THEN** the screen first shows "Carregando cliente…" with "C0016", and then "C0016" with "Não foi possível carregar o nome do cliente.", and the product search stays available

#### Scenario: Leaving before the order opens

- **WHEN** a seller opens `/pedidos/novo?cliente=C0016` and goes to Clientes before the API answers
- **THEN** the portal stays on Clientes after the answer arrives

#### Scenario: New draft for an active customer

- **WHEN** a seller opens `/pedidos/novo?cliente=C0016` and the API answers 201 with draft #42 for C0016 (Instaladora Garanhuns Ltda)
- **THEN** the address becomes `/pedidos/42` and the screen shows "Novo pedido" with "Instaladora Garanhuns Ltda" and "C0016" and no items

#### Scenario: Resume the draft

- **WHEN** a seller opens `/pedidos/42`, whose draft has the item P0101 with quantity 3
- **THEN** the screen shows the line P0101 with quantity 3

#### Scenario: No customer chosen

- **WHEN** a seller opens `/pedidos/novo` without a customer
- **THEN** the page shows "Escolha um cliente na busca para começar um pedido." with a link to Clientes

#### Scenario: Customer not active

- **WHEN** a seller opens `/pedidos/novo?cliente=C0020` and the API answers 422
- **THEN** the page shows "Este cliente não está ativo: novos pedidos não são permitidos."

#### Scenario: Customer outside the portfolio

- **WHEN** a seller opens `/pedidos/novo?cliente=C0099` and the API answers 403
- **THEN** the page shows "Você não tem acesso a este cliente"

#### Scenario: Order already sent

- **WHEN** a seller opens `/pedidos/43`, whose status is SENT_TO_ERP
- **THEN** the page shows "Este pedido não está mais em rascunho e não pode ser alterado." and offers no way to change items

#### Scenario: Order of someone else

- **WHEN** a seller opens `/pedidos/44` and the API answers 403
- **THEN** the page shows "Você não tem acesso a este pedido"

#### Scenario: Address that is not an order

- **WHEN** a seller opens `/pedidos/abc` or `/pedidos/0`
- **THEN** the page shows "Pedido não encontrado" and no order is requested from the API

### Requirement: The screen shows when the draft was saved

The screen SHALL show "Rascunho #<id> salvo automaticamente às HH:MM" for a
DRAFT order, and "Pedido #<id> bloqueado por limite · salvo às HH:MM" for a
CREDIT_BLOCKED order. The time comes from the order's last save, in
America/Recife.

#### Scenario: Draft save time

- **WHEN** draft #42 was last saved at 2026-12-02T15:08:00Z
- **THEN** the screen shows "Rascunho #42 salvo automaticamente às 12:08"

### Requirement: The seller finds and adds active products

The product search SHALL show only the active products the API returns, each
with code, description, unit, and price in reais. Pressing Enter in the search
SHALL add the first result with quantity 1. The search SHALL accept at most 100
characters, the limit of the API. Each result SHALL also offer its own
add action. After an add, the search SHALL clear and keep the focus. When
nothing matches, the screen SHALL show "Nenhum produto ativo encontrado." While
the search runs, the screen SHALL show "Buscando produtos…". When the search
fails, the screen SHALL show "Não foi possível buscar produtos. Tente de novo."
and keep the order as saved. The results shown SHALL always be those of the text
typed now; results of an earlier text SHALL NOT be shown or added. Pressing
Enter before the results of the typed text arrive SHALL search that text at once
and add its first result when it arrives; more Enter presses while it waits
SHALL NOT add it again. If the seller changes the text before those results
arrive, that Enter SHALL be dropped and the text typed since SHALL be kept; it
SHALL also be dropped when the seller leaves the screen first.

#### Scenario: Search shows active products

- **WHEN** the seller types "cabo" and the API answers P0101 "Cabo flexível 2,5 mm" in RL at R$ 189,90
- **THEN** the result shows "P0101", "Cabo flexível 2,5 mm", "RL", and "R$ 189,90"

#### Scenario: Enter adds the first result

- **WHEN** the results show P0101 first and the seller presses Enter in the search
- **THEN** P0101 is added with quantity 1, and the search is empty and focused

#### Scenario: Enter before the new results arrive

- **WHEN** the results of "cabo" are shown, and the seller replaces the text with "disjuntor" and presses Enter at once
- **THEN** P0303 "Disjuntor bipolar 20 A" is added with quantity 1, and no product of "cabo" is added

#### Scenario: Enter pressed twice while the results arrive

- **WHEN** the seller types "disjuntor" and presses Enter twice before the results arrive
- **THEN** P0303 is added once, with quantity 1

#### Scenario: Typing goes on after an Enter that waits

- **WHEN** the seller types "cabo", presses Enter, and replaces the text with "disj" before the results of "cabo" arrive
- **THEN** no product is added and the search still shows "disj"

#### Scenario: Leaving with an Enter that waits

- **WHEN** the seller types "cabo", presses Enter, and leaves the screen before the results of "cabo" arrive
- **THEN** no product is added to the order

#### Scenario: Search text longer than the API accepts

- **WHEN** the seller types 101 characters in the search
- **THEN** the search keeps the first 100

#### Scenario: Nothing found

- **WHEN** the seller types "xyz" and the API answers no product
- **THEN** the screen shows "Nenhum produto ativo encontrado."

#### Scenario: Search fails

- **WHEN** the seller types "cabo" and the product search answers 500 or fails on the network
- **THEN** the screen shows "Não foi possível buscar produtos. Tente de novo." and the items stay as saved

### Requirement: The seller edits the order items and every change is saved

Every add, quantity change, and removal SHALL be sent to the API. The items,
counter, total, available after the order, excess, and save time SHALL show the
API's answer on the same screen. Adding a product already in the order SHALL sum
its quantity on the same line and show "<código> já estava no pedido: quantidade
somada". The quantity SHALL be a whole number from 1 to 9999. It is sent when
the seller leaves the field or presses Enter. Another value SHALL NOT be sent,
and the line SHALL show "Use um número inteiro de 1 a 9999". The items heading
SHALL read "Itens do pedido (<n>/50)". With 50 items, adding another SHALL show
"Um pedido tem no máximo 50 itens" without sending it (RN-06). The changes of
one order SHALL be sent one after another, in the order the seller made them,
so the screen ends with the order as the server last saved it. A line SHALL keep
what the seller is typing while other changes are answered, and SHALL show its
saved quantity again only when its own change fails. A quantity already sent
for a line SHALL NOT be sent again while it waits for its answer, and a new value
is compared with the last value asked for, not with the saved one. A product
added again while its earlier add waits SHALL also show the sum notice, which
the seller SHALL be able to dismiss. New
products still waiting to be added SHALL count toward the 50 items.

#### Scenario: Repeated product

- **WHEN** P0101 is in the order with quantity 3 and the seller adds P0101 again, and the API answers the line with quantity 4
- **THEN** the order shows one P0101 line with quantity 4 and "P0101 já estava no pedido: quantidade somada"

#### Scenario: Quantity change updates the totals

- **WHEN** the seller sets P0101 to 10 and the API answers total R$ 1.899,00 and available limit R$ 2.500,00
- **THEN** the line subtotal reads R$ 1.899,00, the total reads R$ 1.899,00, and the available after the order reads R$ 601,00

#### Scenario: Invalid quantity

- **WHEN** the seller types 0, 10000, or 2,5 as the quantity of P0101 and leaves the field
- **THEN** nothing is sent and the line shows "Use um número inteiro de 1 a 9999"

#### Scenario: Remove an item

- **WHEN** the seller removes P0101 and the API answers the order without it
- **THEN** the line disappears and the heading reads "Itens do pedido (0/50)"

#### Scenario: Fifty items

- **WHEN** the order has 50 items and the seller tries to add another product
- **THEN** nothing is sent and the screen shows "Um pedido tem no máximo 50 itens"

#### Scenario: Typing in another line while a change is answered

- **WHEN** the seller sets P0101 to 10, starts typing 5 in P0303, the answer for P0101 arrives, and then the seller presses Enter in P0303
- **THEN** P0303 still shows 5 when Enter is pressed, its change is sent, and the screen ends with P0101 at 10 and P0303 at 5

#### Scenario: A quantity is sent once

- **WHEN** the seller types 10 in P0101, presses Enter, and leaves the field before the answer arrives
- **THEN** only one change of P0101 is sent

#### Scenario: Fiftieth item still waiting

- **WHEN** the order has 49 items, the seller adds a new product, and before that answer arrives adds another new product
- **THEN** only the first is sent and the screen shows "Um pedido tem no máximo 50 itens"

#### Scenario: Dismiss the sum notice

- **WHEN** the screen shows "P0101 já estava no pedido: quantidade somada" and the seller activates "Dispensar aviso"
- **THEN** the notice disappears

#### Scenario: Back to the saved quantity before the answer

- **WHEN** P0101 is saved with 3, the seller sets it to 10, and before that answer arrives sets it back to 3
- **THEN** both changes are sent in order and the order ends with P0101 at 3

#### Scenario: Same product added twice in a row

- **WHEN** P0101 is not in the order and the seller adds it twice before the first answer arrives
- **THEN** the order ends with P0101 at 2 and the screen shows "P0101 já estava no pedido: quantidade somada"

#### Scenario: Changes in quick succession

- **WHEN** the seller sets P0101 to 10 and, before that answer arrives, sets P0303 to 5
- **THEN** the change of P0303 is sent only after the change of P0101 is answered, and the screen ends with P0101 at 10, P0303 at 5, and the total the server answered last

### Requirement: Total and limit stay visible

The screen SHALL show the available limit, the order total, the available after
the order, and a usage bar. The available limit and the total come from the
order answered by the API; the available after the order is the available limit
minus the total, and the bar shows the total as a share of the available limit.
When the available limit is zero or less, the screen SHALL show "Sem limite
disponível" instead of a share, with the bar full. The screen MUST NOT ask the
ERP for any of them (RN-14). Below 1024 px, a footer fixed while the page
scrolls SHALL show the available limit, the total, the available after the order
(highlighted when negative), and the usage bar. On wide screens the limit box
SHALL sit beside the items instead.

#### Scenario: Limit box values

- **WHEN** the order total is R$ 1.899,00 and the available limit is R$ 2.500,00
- **THEN** the limit box shows "Limite disponível" R$ 2.500,00, "Total do pedido" R$ 1.899,00, "Disponível após o pedido" R$ 601,00, and a usage bar at 76%

#### Scenario: No available limit

- **WHEN** the order total is R$ 189,90 and the available limit is R$ 0,00
- **THEN** the limit box shows "Sem limite disponível" and the usage bar is full

#### Scenario: Footer on a phone

- **WHEN** a seller scrolls an order with many items at 390 px, with total R$ 2.802,00 and available limit R$ 2.500,00
- **THEN** the footer stays at the bottom of the screen with "Limite disponível" R$ 2.500,00, "Total do pedido" R$ 2.802,00, "Disponível após o pedido" -R$ 302,00 highlighted, and the usage bar

### Requirement: An order above the limit is blocked on the screen

When the order's excess is above zero, the screen SHALL show the available
limit, the total, and "Passou R$ X do limite disponível", and SHALL say "Envio
indisponível: o total passou do limite disponível." (US-006, RN-03). A
CREDIT_BLOCKED order SHALL open with that block. After its first saved change,
the screen SHALL show it as a draft again.

#### Scenario: Change pushes the total over the limit

- **WHEN** the seller sets P0101 to 15 and the API answers total R$ 2.848,50, available limit R$ 2.500,00, and excess R$ 348,50
- **THEN** the screen shows "Passou R$ 348,50 do limite disponível" and "Envio indisponível: o total passou do limite disponível."

#### Scenario: Back within the limit

- **WHEN** the order is over the limit and the seller lowers a quantity so the API answers excess zero
- **THEN** the over-limit messages disappear

#### Scenario: Credit-blocked order

- **WHEN** a seller opens Novo pedido for C0016 and the API answers 200 with order #42 in CREDIT_BLOCKED, excess R$ 348,50
- **THEN** the screen shows "Pedido #42 bloqueado por limite", "Passou R$ 348,50 do limite disponível", the available limit, and the total
- **AND** after the seller changes an item and the API answers status DRAFT, the screen shows "Rascunho #42 salvo automaticamente"

### Requirement: A failed change keeps the saved order

When a change fails, the screen SHALL keep the last saved order and explain,
also when other changes of the order are still waiting to be sent, and also when
the device reports it is offline (the change fails at once instead of waiting
for the connection):

- network or server failure: "Não foi possível salvar a alteração. Confira a conexão e tente de novo."
- 400: "A quantidade de uma linha vai até 9999."
- 409: "Este pedido não está mais em rascunho e não pode ser alterado."
- 422: "O pedido não aceitou a alteração. Confira se o cliente e o produto continuam ativos e se o pedido tem menos de 50 itens." (the API uses 422 for a 51st item, an inactive product, and an inactive customer, without telling them apart)
- 401: the existing session rule returns to sign-in.

#### Scenario: Network error

- **WHEN** P0101 has quantity 3 and the seller sets it to 10 but the request fails on the network
- **THEN** the screen still shows quantity 3 and the saved totals, with "Não foi possível salvar a alteração. Confira a conexão e tente de novo."

#### Scenario: A change fails while another waits

- **WHEN** the seller sets P0101 to 10, sets P0303 to 5 before that answer arrives, and the change of P0101 then fails on the network while the change of P0303 succeeds
- **THEN** P0101 shows 3 again, P0303 shows 5, and the screen shows "Não foi possível salvar a alteração. Confira a conexão e tente de novo."

#### Scenario: Change while offline

- **WHEN** the device is offline and the seller sets P0101 from 3 to 10
- **THEN** the screen shows "Não foi possível salvar a alteração. Confira a conexão e tente de novo." and P0101 shows 3 again

#### Scenario: Line above 9999

- **WHEN** the seller adds a product whose line would pass 9999 units and the API answers 400
- **THEN** the screen keeps the saved order and shows "A quantidade de uma linha vai até 9999."

#### Scenario: Change refused by the order rules

- **WHEN** the seller adds a product and the API answers 422
- **THEN** the screen keeps the saved order and shows "O pedido não aceitou a alteração. Confira se o cliente e o produto continuam ativos e se o pedido tem menos de 50 itens."

### Requirement: The seller leaves with the draft saved

"Salvar rascunho e sair" SHALL take the seller to the customer's record, with
the draft kept. When a change is still waiting for its answer, the button SHALL
report that it is busy and leave only after every waiting change is answered; if
one fails, the seller SHALL stay on the screen with its message.

#### Scenario: Save and leave

- **WHEN** the seller activates "Salvar rascunho e sair" on draft #42 of C0016
- **THEN** the portal shows the record of C0016, and opening `/pedidos/42` again shows the same items

#### Scenario: Leaving while a change waits

- **WHEN** the seller types 10 in P0101 and activates "Salvar rascunho e sair" before that change is answered
- **THEN** the portal moves to the record of C0016 only after the change is saved, and the draft has P0101 at 10

#### Scenario: Leaving when a waiting change fails

- **WHEN** the seller types 10 in P0101, activates "Salvar rascunho e sair", and that change fails on the network
- **THEN** the seller stays on the order screen with "Não foi possível salvar a alteração. Confira a conexão e tente de novo."

### Requirement: The new order screen fits every width

At 390 px, 768 px, and 1280 px the new order screen SHALL fit without
horizontal scrolling and keep its text uncut. It SHALL keep touch targets of at
least 44 px and have no accessibility violation. Below 1024 px, the fixed footer
SHALL NOT cover the field or button that has the keyboard focus.

#### Scenario: Screen at each width

- **WHEN** a draft with items is opened at 390 px, 768 px, and 1280 px
- **THEN** the page has no horizontal scroll, the quantity fields and buttons are at least 44 px tall, and an accessibility scan finds no violation

#### Scenario: Focus is not covered by the footer

- **WHEN** a seller moves with Tab to the last line of a long order at 390 px
- **THEN** the focused field is fully visible above the fixed footer
