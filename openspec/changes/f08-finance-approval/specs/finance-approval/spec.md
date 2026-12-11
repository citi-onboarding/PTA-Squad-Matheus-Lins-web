## Purpose

Lets a credit-blocked order leave the block through finance: the seller or the
manager forwards it with a justification, finance approves it (sending it to the
ERP) or refuses it from a queue, and the seller sees the decision on the order
(F08, US-008, RN-03, RN-12, RN-13).

## ADDED Requirements

### Requirement: The seller or manager forwards a credit-blocked order from its detail

The order detail SHALL offer "Encaminhar ao financeiro" to the seller and the
manager for an order in `CREDIT_BLOCKED` that the user may edit, and SHALL NOT
offer it for any other status or role. The action SHALL open a dialog with a
required "Justificativa" field of 1 to 500 characters after trimming. An empty
justification SHALL show "Escreva a justificativa." and a longer one "A
justificativa pode ter até 500 caracteres.", both without a request. Confirming
SHALL send the trimmed justification; on success the detail SHALL show the
"Aguardando financeiro" status, the justification, and the forward in the
history. A refusal SHALL keep the dialog open with a Portuguese message: 400
"Confira a justificativa e tente novamente.", 403 "Você não tem permissão para
encaminhar este pedido.", 404 "Pedido não encontrado.", 409 "Este pedido não
está mais bloqueado por crédito." (and the detail is read again), and any other
failure "Não foi possível encaminhar o pedido. Tente novamente.".

#### Scenario: Forward without a justification

- **WHEN** the seller opens a credit-blocked order, chooses "Encaminhar ao financeiro", and confirms with an empty or blank justification
- **THEN** the dialog shows "Escreva a justificativa." and no request is sent

#### Scenario: Justification too long

- **WHEN** the seller confirms with a justification longer than 500 characters
- **THEN** the dialog shows "A justificativa pode ter até 500 caracteres." and no request is sent

#### Scenario: Seller forwards a blocked order

- **WHEN** the seller types a justification and confirms
- **THEN** the trimmed justification is sent, and the detail shows "Aguardando financeiro", the justification, and the forward with the justification in the history

#### Scenario: Manager forwards a blocked order

- **WHEN** the manager opens a seller's credit-blocked order
- **THEN** "Encaminhar ao financeiro" is offered and forwarding works as for the seller

#### Scenario: Order not credit-blocked

- **WHEN** the order is a draft, awaiting finance, sent to the ERP, or refused
- **THEN** "Encaminhar ao financeiro" is not offered

#### Scenario: Order changed meanwhile

- **WHEN** the API answers the forward with 409
- **THEN** the dialog shows "Este pedido não está mais bloqueado por crédito." and the detail is read again

#### Scenario: Other forward failures

- **WHEN** the API answers the forward with 400, 403, 404, or a server error
- **THEN** the dialog shows the Portuguese message for that answer and no English text

### Requirement: The seller or manager forwards an over-limit order from the order builder

When the order builder shows that the order total is above the available limit
("Passou R$ X do limite disponível"), the limit block SHALL offer "Encaminhar ao
financeiro", with the same dialog, limits, and messages as the order detail, and
SHALL NOT offer it while the total is within the limit. "Enviar" SHALL stay
disabled above the limit. Confirming a valid justification SHALL first wait for
pending item changes. When the saved order is then within the limit, it SHALL
NOT send or forward: the dialog closes and the builder offers "Enviar ao ERP".
Otherwise it SHALL recalculate the limit with the ERP's current receivables
without sending (`POST /customers/:code/refresh`, then a new read of the order;
PM decision 2026-12-11). When the recalculated limit covers the order, it SHALL
NOT send or forward: the dialog closes, the builder shows "O limite atualizado
cobre este pedido. Você já pode enviar ao ERP." and enables "Enviar ao ERP", and
the seller decides whether to send. When the limit cannot be recalculated, it
SHALL NOT send or forward: the dialog closes and the builder shows "Não foi
possível conferir o limite no ERP agora. Nada foi enviado. Tente de novo em
alguns minutos.". When the order is still above the recalculated limit, for a
`DRAFT` order it SHALL then send the order (US-007),
and when the API answers the send with the credit block (422
`CREDIT_LIMIT_EXCEEDED`, the order now `CREDIT_BLOCKED`) it SHALL forward the
order with the trimmed justification and open the order detail showing
"Aguardando financeiro". For an order already `CREDIT_BLOCKED` it SHALL forward
without sending. When the send ends in any other outcome (sent to the ERP, price
review, or another failure), it SHALL NOT forward: the dialog closes and the
builder shows that outcome as the seller's send does. When the forward fails
after the block, the dialog SHALL stay open with the forward message and the
order stays `CREDIT_BLOCKED`.

#### Scenario: Draft above the limit is sent and forwarded

- **WHEN** the seller, on a draft above the limit, chooses "Encaminhar ao financeiro", types a justification, and confirms
- **THEN** the order is sent, the API credit-blocks it, the trimmed justification is forwarded, and the order detail shows "Aguardando financeiro"

#### Scenario: Credit-blocked order is forwarded without a send

- **WHEN** the seller opens a credit-blocked order above the limit in the builder and forwards it with a justification
- **THEN** no send is made, the justification is forwarded, and the order detail shows "Aguardando financeiro"

#### Scenario: The recalculated limit covers the order

- **WHEN** the seller confirms the builder's forward and the limit recalculated with the ERP's current receivables covers the order total
- **THEN** nothing is sent or forwarded, the builder shows "O limite atualizado cobre este pedido. Você já pode enviar ao ERP.", and "Enviar ao ERP" is enabled

#### Scenario: The limit cannot be recalculated

- **WHEN** the seller confirms the builder's forward and the ERP does not answer the limit recalculation
- **THEN** nothing is sent or forwarded and the builder shows "Não foi possível conferir o limite no ERP agora. Nada foi enviado. Tente de novo em alguns minutos."

#### Scenario: The send is not blocked

- **WHEN** the limit grows in the ERP between the recalculation and the send, and the send made before the forward is accepted by the ERP
- **THEN** nothing is forwarded and the seller sees the sent order as after "Enviar"

#### Scenario: The price changed on the send

- **WHEN** the send made before the forward answers with a price change
- **THEN** nothing is forwarded, the dialog closes, and the builder shows the price dialog

#### Scenario: The forward fails after the block

- **WHEN** the send credit-blocks the order and the forward answers with a server error
- **THEN** the dialog shows "Não foi possível encaminhar o pedido. Tente novamente."

#### Scenario: Blank justification in the builder

- **WHEN** the seller confirms the builder's forward with a blank justification
- **THEN** the dialog shows "Escreva a justificativa." and neither a send nor a forward is made

#### Scenario: Order within the limit

- **WHEN** the order total is within the available limit
- **THEN** the builder offers no "Encaminhar ao financeiro"

#### Scenario: A pending change brings the order within the limit

- **WHEN** the seller lowers a quantity so the total is within the limit and confirms the forward before the change is saved
- **THEN** once the change is saved nothing is sent or forwarded, the dialog closes, and "Enviar ao ERP" is enabled

### Requirement: Finance reads the queue of orders awaiting a decision

The portal SHALL offer the page `/financeiro/fila`, titled "Fila do financeiro",
and a "Fila do financeiro" menu entry, to finance only. The page SHALL list every
order awaiting finance in the order the API returns them (oldest forward first),
each with the order number, the customer name and code, the seller, the total,
the available limit, the amount above it, and the justification, with amounts in
Brazilian reais (RN-13). It SHALL show a loading state, "Nenhum pedido
aguardando" when the list is empty, and "Não foi possível carregar a fila." with
"Tentar de novo" when the read fails. A seller, manager, or admin opening the page
SHALL see "Você não tem acesso a esta página" and no menu entry.

#### Scenario: Finance opens the queue

- **WHEN** finance opens the queue with two orders awaiting finance
- **THEN** both orders appear in the API order, each with customer, seller, total, available limit, excess, and justification in reais

#### Scenario: Negative available limit

- **WHEN** a customer's available limit is below zero
- **THEN** the queue shows it as a negative amount in reais

#### Scenario: Empty queue

- **WHEN** finance opens the queue and no order awaits finance
- **THEN** the page shows "Nenhum pedido aguardando"

#### Scenario: Queue read fails

- **WHEN** the queue cannot be read
- **THEN** the page shows "Não foi possível carregar a fila." and "Tentar de novo" reads it again

#### Scenario: Other roles

- **WHEN** a seller, the manager, or admin opens `/financeiro/fila`
- **THEN** the page shows "Você não tem acesso a esta página" and the menu has no "Fila do financeiro" entry

### Requirement: Finance approves an order and sees the send outcome

Each queue order SHALL offer "Aprovar". Approving SHALL send the approval and,
while it runs, show on that order that it is sending and disable "Aprovar" and
"Recusar" on every queue order, so no second decision starts before the outcome
is shown. Every
outcome SHALL be shown in Portuguese next to that order or as a page message,
and the queue SHALL be read again after every outcome except the price review:

- success: "Pedido #<id> aprovado e enviado ao ERP com o número <erp number>."
  and the order leaves the queue;
- price changed (409 `PRICE_CHANGED`): the same price dialog the seller sees
  when sending an order, listing each changed product by description (or by
  product code when the description cannot be read) with the old and new unit
  price and the new total; "Confirmar" approves again with the price review,
  and closing it keeps the order in the queue without a request;
- send failed or uncertain (502): "Pedido #<id> aprovado, mas o envio ao ERP
  não foi confirmado. O vendedor pode tentar de novo pelo pedido.";
- stopped before the send (422): "O cliente não está ativo no ERP.", "Um
  produto do pedido não está ativo no ERP.", or "O ERP não respondeu. Tente
  aprovar de novo mais tarde.", and the order stays in the queue; a confirmed
  ERP refusal shows "O ERP recusou o pedido." followed by the API reason;
- already decided (409 other than a price change): "Este pedido já foi
  decidido.";
- 403 "Você não tem permissão para aprovar pedidos.", 404 "Pedido não
  encontrado.", and any other failure "Não foi possível aprovar o pedido. Tente
  novamente.".

#### Scenario: Finance approves

- **WHEN** finance chooses "Aprovar" on a queue order and the API sends it to the ERP
- **THEN** the page shows the ERP number and the order leaves the queue

#### Scenario: One approval at a time

- **WHEN** finance approves an order and the API has not answered yet
- **THEN** that order shows that it is sending, and "Aprovar" and "Recusar" are disabled on every queue order until the outcome is shown

#### Scenario: Seller sees the approval

- **WHEN** the seller opens an order finance approved and the ERP accepted
- **THEN** the detail shows "Enviado ao ERP" and the history shows the approval by finance

#### Scenario: Price changed on approval

- **WHEN** finance approves an order whose ERP price changed
- **THEN** the price dialog lists the changed products with old and new prices, and "Confirmar" approves again with the price review and shows the ERP number

#### Scenario: Price dialog closed

- **WHEN** finance closes the price dialog without confirming
- **THEN** no request is sent and the order stays in the queue

#### Scenario: Send failed after approval

- **WHEN** the approval answers 502
- **THEN** the page says the approval stood, the send was not confirmed, and the seller may retry from the order, and the queue is read again

#### Scenario: Approval stopped before the send

- **WHEN** the approval answers 422 because the customer is no longer active
- **THEN** the page shows "O cliente não está ativo no ERP." and the order is still in the queue

#### Scenario: Order already decided

- **WHEN** the approval answers 409 without a price change
- **THEN** the page shows "Este pedido já foi decidido." and the queue is read again

#### Scenario: Other approval failures

- **WHEN** the approval answers 400, 403, 404, or a server error
- **THEN** the page shows the Portuguese message for that answer and no English text

### Requirement: Finance refuses an order with a reason

Each queue order SHALL offer "Recusar", which opens a dialog with a required
"Motivo da recusa" field of 1 to 500 characters after trimming. An empty reason
SHALL show "Escreva o motivo da recusa." and a longer one "O motivo pode ter até
500 caracteres.", both without a request. Confirming SHALL send the trimmed
reason; on success the page SHALL show "Pedido #<id> recusado." and the order
SHALL leave the queue. A refusal by the API SHALL keep the dialog open with a
Portuguese message: 400 "Confira o motivo e tente novamente.", 403 "Você não tem
permissão para recusar pedidos.", 404 "Pedido não encontrado.", 409 "Este pedido
já foi decidido." (and the queue is read again), and any other failure "Não foi
possível recusar o pedido. Tente novamente.".

#### Scenario: Refuse without a reason

- **WHEN** finance chooses "Recusar" and confirms with an empty or blank reason
- **THEN** the dialog shows "Escreva o motivo da recusa." and no request is sent

#### Scenario: Finance refuses

- **WHEN** finance types a reason and confirms
- **THEN** the trimmed reason is sent, the page shows "Pedido #<id> recusado.", and the order leaves the queue

#### Scenario: Seller sees the refusal

- **WHEN** the seller opens an order finance refused
- **THEN** the detail shows "Recusado" and the refusal reason, and the history shows the refusal with the reason

#### Scenario: Refusal failures

- **WHEN** the API answers the refusal with 400, 403, 404, 409, or a server error
- **THEN** the dialog shows the Portuguese message for that answer and no English text

### Requirement: Orders show the finance statuses and decision

Wherever an order status is shown (order detail, its history, Meus pedidos, and
the customer's orders), `AWAITING_FINANCE` SHALL read "Aguardando financeiro"
(warning), `APPROVED` "Aprovado" (info), and `REJECTED` "Recusado" (error). The
order detail SHALL show "Justificativa do encaminhamento" when the order has a
forward justification and "Motivo da recusa" when it has a refusal reason. The
Meus pedidos status filter SHALL offer the three statuses and ask the listing for
the chosen one.

#### Scenario: Detail of an order awaiting finance

- **WHEN** the seller opens an order awaiting finance
- **THEN** the detail shows "Aguardando financeiro" and the justification, and no refusal reason

#### Scenario: Filter by a finance status

- **WHEN** the seller filters Meus pedidos by "Aguardando financeiro", "Aprovado", or "Recusado"
- **THEN** the listing asks for `status=AWAITING_FINANCE`, `APPROVED`, or `REJECTED` and each order shows that label

#### Scenario: Status label in the customer's orders

- **WHEN** a customer's orders include a refused order
- **THEN** that order reads "Recusado"

### Requirement: The finance flow works on a phone and by keyboard

The forward dialog, the queue, the approval, the price dialog, and the refusal
dialog SHALL work at 390 px without horizontal scrolling and by keyboard only,
with labelled fields, the queue shown as cards below the desktop breakpoint, and
no axe violations at 390 and 1280 px.

#### Scenario: Whole flow at 390 px by keyboard

- **WHEN** the seller forwards an order and finance approves another and refuses a third, at 390 px using only the keyboard
- **THEN** every action is reached and completed, the page never scrolls horizontally, and axe reports no violations
