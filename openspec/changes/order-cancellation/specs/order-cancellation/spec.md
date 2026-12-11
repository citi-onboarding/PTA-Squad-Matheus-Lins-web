## Purpose

Lets the seller or manager cancel a draft or credit-blocked order from the
portal and shows the Cancelled status (F08, RN-12).

## ADDED Requirements

### Requirement: The user cancels a draft or credit-blocked order with confirmation

The order detail and the order builder SHALL offer "Cancelar pedido" for an
order in `DRAFT` or `CREDIT_BLOCKED` that the user may edit, and SHALL NOT offer
it for any other status. The button SHALL open a confirmation with the text
"Cancelar este pedido? Ele não poderá ser enviado depois." and an optional
reason of at most 500 characters. Confirming SHALL cancel the order and show its
detail with the "Cancelado" status, whose history shows who cancelled, when,
and the reason. A reason longer than 500 characters SHALL be refused in the
dialog without a request. A failed cancellation SHALL show a message in the
dialog.

#### Scenario: Cancel a credit-blocked order from the detail

- **WHEN** the seller opens a credit-blocked order, chooses "Cancelar pedido", types a reason, and confirms
- **THEN** the cancellation is sent with the reason and the detail shows "Cancelado" with the reason in the history

#### Scenario: Cancel a draft from the builder

- **WHEN** the seller chooses "Cancelar pedido" in the builder and confirms without a reason
- **THEN** the cancellation is sent without a reason and the order detail shows "Cancelado"

#### Scenario: Order that already left

- **WHEN** the order is sent to the ERP or awaiting finance
- **THEN** "Cancelar pedido" is not offered

#### Scenario: Cancellation fails

- **WHEN** the API refuses the cancellation
- **THEN** the dialog shows "Não foi possível cancelar o pedido. Tente novamente."

### Requirement: Meus pedidos filters cancelled orders

Meus pedidos SHALL offer "Cancelado" in the status filter, and the order status
SHALL read "Cancelado" with the neutral variant.

#### Scenario: Filter by Cancelado

- **WHEN** the seller filters Meus pedidos by "Cancelado"
- **THEN** the listing asks for `status=CANCELLED` and each order shows "Cancelado"

### Requirement: Cancelling works on a phone and by keyboard

The confirmation SHALL be usable at 390 px without horizontal scrolling, by
keyboard only, with no axe violations.

#### Scenario: Keyboard at 390 px

- **WHEN** the seller cancels an order at 390 px using only the keyboard
- **THEN** the dialog opens, takes the reason, confirms, and the page has no axe violations
