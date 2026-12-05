## ADDED Requirements

### Requirement: The seller sends an eligible order with one click

The order screen SHALL show "Enviar ao ERP", enabled only when the order has at
least one valid item and the total fits the available limit (F07, US-007). A
click MUST send the order once through the API. While the submission runs, the
button MUST stay disabled and the screen MUST show "Enviando ao ERP…" with "Não
feche nem recarregue: o envio continua e não cria pedido em dobro". Uniqueness
of the ERP order is guaranteed by the API (RN-07). A click while item changes
are still saving MUST send only after every one of them is saved, so the ERP
gets the order the seller sees; if one of them fails, nothing MUST be sent.

#### Scenario: Successful submission

- **GIVEN** an eligible order
- **WHEN** the seller clicks "Enviar ao ERP" and the API accepts it with ERP number 4321
- **THEN** the screen shows "Enviando ao ERP…" while the request runs
- **AND** then shows "Pedido enviado ao ERP: nº 4321" and opens the order detail `/pedidos/:id/detalhes` (F09)

#### Scenario: Two quick clicks

- **GIVEN** an eligible order
- **WHEN** the seller clicks "Enviar ao ERP" twice in quick succession
- **THEN** only one submission request is sent

#### Scenario: Send while a change is saving

- **GIVEN** an eligible order whose quantity the seller just changed from 3 to 10
- **WHEN** the seller clicks "Enviar ao ERP" before the change is saved
- **THEN** the submission request is sent only after the change is saved, with quantity 10

#### Scenario: Send while a change fails

- **GIVEN** an eligible order whose quantity change is still saving
- **WHEN** the seller clicks "Enviar ao ERP" and the change fails
- **THEN** no submission request is sent and "Enviar ao ERP" is enabled again

#### Scenario: Empty order or order over the limit

- **GIVEN** an order without items, or whose total exceeds the available limit
- **WHEN** the screen is shown
- **THEN** "Enviar ao ERP" is disabled

### Requirement: A changed price is confirmed before sending

When the API reports that ERP prices changed, the screen SHALL show a dialog
with each changed item, its old and new unit price, the new order total in
reais, and "Confirmar" (RN-12, RN-13). Nothing MUST be sent again until the
seller confirms. "Confirmar" MUST resubmit confirming exactly the review shown.

#### Scenario: Price changed

- **GIVEN** an eligible order whose product price changed in the ERP
- **WHEN** the seller sends it
- **THEN** the dialog lists the changed items with old price, new price, and the new total
- **AND** no further submission happens until "Confirmar"

#### Scenario: Seller confirms the new prices

- **GIVEN** the price dialog is open
- **WHEN** the seller clicks "Confirmar"
- **THEN** the order is submitted again confirming that price review

### Requirement: A blocked submission explains the block and sends nothing

When the API blocks the submission, the screen SHALL keep the seller on the
order and explain the block in Portuguese:

- credit: the available limit, the total, and how much it exceeds the limit;
- customer not active: "Cliente [status]: o pedido não foi enviado. O ERP só
  aceita pedidos de clientes ativos.", where the status is the customer's, such
  as "Bloqueado";
- ERP unavailable: that the ERP could not confirm the order now, with the total.

When the API reports that the seller no longer has access to the customer, the
screen SHALL show "Você não tem mais acesso a este cliente.".

#### Scenario: Credit limit exceeded at submission

- **GIVEN** the customer's available limit dropped below the order total
- **WHEN** the seller sends the order
- **THEN** the screen shows the available limit, the total, and the excess in reais and stays on the order

#### Scenario: Customer no longer active

- **GIVEN** the customer is no longer active
- **WHEN** the seller sends the order
- **THEN** the screen shows "Cliente Bloqueado: o pedido não foi enviado. O ERP só aceita pedidos de clientes ativos." and nothing is sent

#### Scenario: ERP cannot confirm the order

- **GIVEN** the ERP cannot confirm prices or credit
- **WHEN** the seller sends the order
- **THEN** the screen says the ERP could not confirm the order now and stays on the order

#### Scenario: Seller lost access to the customer

- **GIVEN** the customer moved to another portfolio
- **WHEN** the seller sends the order
- **THEN** the screen shows "Você não tem mais acesso a este cliente."

### Requirement: A definitive refusal returns to building

When the ERP definitively refuses the order, the screen SHALL show the reason
the API gives for the refusal, which is in Portuguese, and return to building
the order, which is editable again. When the API rejects the order contents for
another reason, the screen SHALL show a fixed Portuguese text and MUST NOT show
the API text, which is not in Portuguese.

#### Scenario: ERP refuses the order

- **GIVEN** an eligible order that the ERP refuses
- **WHEN** the submission ends
- **THEN** the screen shows the reason in Portuguese and the order items are editable again

#### Scenario: A product is no longer offered

- **GIVEN** an order with a product that the ERP no longer offers
- **WHEN** the seller sends it
- **THEN** the screen shows "Um produto do pedido não está mais disponível no ERP. Ajuste os itens e envie de novo." and the order items stay editable

#### Scenario: Invalid items or amount

- **GIVEN** an order whose items or amount the API rejects
- **WHEN** the seller sends it
- **THEN** the screen shows, for invalid items, "O pedido precisa ter itens válidos e sem repetição. Ajuste os itens e envie de novo.", for an amount out of range, "O valor do pedido passou do máximo aceito. Ajuste os itens e envie de novo.", and for any other rejection, "O pedido não foi aceito. Ajuste os itens e envie de novo."
- **AND** the order items stay editable

### Requirement: A submission error offers Tentar de novo

When the submission ends without a confirmed ERP outcome, the screen SHALL show
the error with "Tentar de novo", which resubmits the same order. The screen
MUST never offer to rebuild the order (RN-07).

#### Scenario: Retry after a submission error

- **GIVEN** a submission that ended in error
- **WHEN** the seller clicks "Tentar de novo" and the API accepts it with ERP number 4321
- **THEN** the same order is resubmitted and the screen shows "Pedido enviado ao ERP: nº 4321"

#### Scenario: Retry fails again

- **GIVEN** a submission that ended in error
- **WHEN** "Tentar de novo" ends in error again
- **THEN** the screen keeps "Tentar de novo" and shows the stuck-order warning
- **AND** it offers no way to build another order

### Requirement: An uncertain order shows the stuck-order warning

The stuck-order warning SHALL read "Não refaça este pedido. O envio pode ter
chegado ao ERP. Fale com a gerência para conferir antes de montar outro.". When
an order is opened in SUBMITTING or SUBMIT_ERROR, the screen MUST read the
order state without submitting it. An order still in SUBMITTING, or whose
submission the API answers with a conflict other than a price review, MUST show
"Enviando ao ERP…" and the stuck-order warning, without an option to rebuild
the order. An order in SUBMIT_ERROR MUST offer "Tentar de novo".

#### Scenario: Order reopened while sending

- **GIVEN** an order in SUBMITTING
- **WHEN** the seller opens it
- **THEN** the screen reads the order state without submitting it
- **AND** shows "Enviando ao ERP…" and the stuck-order warning, with no option to rebuild the order

#### Scenario: Submission answered with a conflict

- **GIVEN** an order whose submission the API answers with a conflict that is not a price review
- **WHEN** the screen reads the order state again and it is still SUBMITTING
- **THEN** the screen shows the stuck-order warning, with no option to rebuild the order

#### Scenario: Order reopened after a submission error

- **GIVEN** an order in SUBMIT_ERROR
- **WHEN** the seller opens it
- **THEN** the screen shows "Tentar de novo" and nothing is sent until the seller clicks it

### Requirement: The submission states fit every width

Every submission state SHALL fit 390 px, 768 px, and 1280 px without horizontal
scrolling or clipped text, with touch targets of at least 44 px, using only
design system components and tokens.

#### Scenario: Submission states on each width

- **GIVEN** a width of 390 px, 768 px, or 1280 px
- **WHEN** the order screen shows a submission state
- **THEN** there is no horizontal scrolling and the page passes the accessibility check
