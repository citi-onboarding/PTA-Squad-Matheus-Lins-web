## Purpose

Lets sellers and the manager upload order and contract PDFs, check the AI triage
next to the document, correct it, and confirm it, so nothing read from a
document is saved without a person's confirmation (F18, F19, F20, US-018,
US-019, US-020, RN-10).

## ADDED Requirements

### Requirement: Sellers and the manager open Triagem

The menu MUST offer "Triagem" to sellers and the manager and MUST NOT offer it
to finance or administrators. Opening `/triagem` or a document under it SHALL
show the page to sellers and the manager. Finance or an administrator opening it
MUST see "Você não tem acesso a esta página", and the portal MUST NOT request any
document for them (RN-08).

#### Scenario: Menu entry by role

- **WHEN** a seller, the manager, finance, or an administrator opens the portal
- **THEN** the menu shows "Triagem" only to the seller and the manager

#### Scenario: Finance is refused

- **WHEN** finance opens `/triagem`
- **THEN** the page reads "Você não tem acesso a esta página" and no document request is made

### Requirement: A person uploads one PDF for triage

The page SHALL let the person choose one PDF of at most 10 MB, by pointer or
keyboard, and send it. A file that is not a PDF or is larger than 10 MB MUST NOT
be sent, and the page MUST explain why: "Envie um arquivo PDF." or "O arquivo
passa de 10 MB.". When the API refuses the file (400), the page MUST read
"Não foi possível enviar este arquivo. Envie um PDF de até 10 MB.". After a
successful upload the page SHALL open the new document's detail, which shows it
as processing.

#### Scenario: Upload opens the processing document

- **WHEN** a seller sends a 2 MB PDF and the API answers 201 with id 42
- **THEN** the detail of document 42 opens and shows that the document is being processed

#### Scenario: Not a PDF

- **WHEN** a seller chooses a `.png` file
- **THEN** the page reads "Envie um arquivo PDF." and nothing is sent

#### Scenario: Larger than 10 MB

- **WHEN** a seller chooses an 11 MB PDF
- **THEN** the page reads "O arquivo passa de 10 MB." and nothing is sent

#### Scenario: The API refuses the file

- **WHEN** the upload answers 400
- **THEN** the page reads "Não foi possível enviar este arquivo. Envie um PDF de até 10 MB." and the list is unchanged

### Requirement: The list shows the visible documents newest first

The page SHALL list the documents the API returns, in the order returned (newest
first). Each item SHALL show the file name; the type as "Pedido", "Contrato",
"Outro", or "Ainda não classificado"; the customer code, or "Cliente não
identificado"; the status as "Na fila" (RECEIVED), "Processando" (PROCESSING),
"Pronto para revisão" (DONE), "Não lido" (UNREADABLE), or "Falhou" (FAILED); and
the upload date and time in America/Recife. Each item SHALL open its detail.
With no document the page SHALL read "Nenhum documento enviado". When the list
fails to load, the page SHALL say so and offer "Tentar de novo".

#### Scenario: Newest first with every field

- **WHEN** the API returns an order uploaded on 2026-12-08 10:15 (Recife) and a contract uploaded on 2026-12-07
- **THEN** the order is listed first with its file name, "Pedido", its customer code, its status label, and "08/12/2026 às 10:15"

#### Scenario: No documents

- **WHEN** the API returns no document
- **THEN** the page reads "Nenhum documento enviado"

#### Scenario: Load failure

- **WHEN** the list answers 500
- **THEN** the page says the documents could not be loaded and "Tentar de novo" asks again

### Requirement: The detail shows the PDF next to the result

The detail SHALL show the document's PDF on one side and the result on the
other; on a screen 390 px wide they SHALL be stacked, the PDF first. The PDF
MUST be fetched with the person's session. When the browser cannot show the PDF
inline, or the PDF cannot be loaded, the detail SHALL offer "Abrir PDF em nova
aba" where it can and MUST still show the result.

#### Scenario: PDF next to the result

- **WHEN** a seller opens a DONE document whose file loads
- **THEN** the PDF and the result are shown side by side

#### Scenario: Browser without an inline viewer

- **WHEN** the browser cannot show the PDF inline
- **THEN** the detail offers "Abrir PDF em nova aba", which opens the document, and the result is still shown

#### Scenario: File unavailable

- **WHEN** the file request fails
- **THEN** the detail reads "Não foi possível carregar o PDF." and the result is still shown

### Requirement: A processing document refreshes on its own

While a document is RECEIVED or PROCESSING, the detail SHALL show that it is
being processed and SHALL ask the API again on its own, without a reload, until
the status changes. It MUST NOT offer any confirmation meanwhile.

#### Scenario: Processing turns into a result

- **WHEN** the detail first answers PROCESSING and a later answer is DONE
- **THEN** the processing message gives way to the result without any action from the person

### Requirement: The result shows type, reason, customer, notes, and steps

For a DONE document the result SHALL show the type and the reason for it; the
customer as legal name, CNPJ, and code, or "Cliente não identificado" when there
is none; when the API marks the customer as outside the reader's portfolio, the
customer SHALL be marked "Fora da sua carteira" and SHALL read "Carteira de
outro vendedor", without the name or the code of the seller who owns it (PM,
2026-12-09); the notes found in the document, presented as text found in the
document that was not followed (RN-19); and the agent steps in order. For an
"Outro" document the result SHALL show only the type, the reason, the forward
block (next requirement but one), and the steps. No credit data is shown (backend ADR 0015).

Each step SHALL have a Portuguese title chosen by its kind and tool, and SHALL
never show JSON, a byte count, or a tool name (PM, 2026-12-09):

| Step                         | Title                             | Details                                                                        |
| ---------------------------- | --------------------------------- | ------------------------------------------------------------------------------ |
| READ                         | "Leitura do documento"            | the file name only                                                             |
| `customer_lookup_cnpj`       | "Busca do cliente pelo CNPJ"      | "Buscado: " the formatted CNPJs; "Encontrado: " the codes or "Nada encontrado" |
| `customer_lookup_name`       | "Busca do cliente pelo nome"      | "Buscado: " the name; "Encontrado: " the codes or "Nada encontrado"            |
| `product_lookup_code`        | "Busca do produto pelo código"    | "Buscado: " the code; "Encontrado: " the codes or "Nada encontrado"            |
| `product_lookup_description` | "Busca do produto pela descrição" | "Buscado: " the description; "Encontrado: " the codes or "Nada encontrado"     |
| `query_customers`            | "Consulta de clientes"            | none                                                                           |
| `query_products`             | "Consulta de produtos"            | none                                                                           |
| `query_receivables`          | "Consulta de títulos"             | none                                                                           |
| `query_contracts`            | "Consulta de contratos"           | none                                                                           |
| `propose_order_draft`        | "Proposta de pedido"              | none                                                                           |
| `propose_contract`           | "Proposta de contrato"            | none                                                                           |
| `suggest_forward`            | "Sugestão de encaminhamento"      | none                                                                           |
| any other tool               | "Consulta do agente"              | none                                                                           |
| TOOL_REFUSED                 | "Consulta recusada"               | none                                                                           |
| NOTE                         | "Texto encontrado no documento"   | the text                                                                       |
| CONCLUSION                   | "Conclusão"                       | the summary                                                                    |

The steps arrive as the backend records them: a READ input
`<file name> (<n> bytes)`; a customer lookup input as a JSON list of strings, a
product lookup input as a JSON string, and every lookup output as a JSON list of
codes; agent tool inputs and outputs as JSON text. A lookup whose input is not a
JSON string or list of strings, or whose output is not a JSON list of strings,
SHALL show only its title.

#### Scenario: Order result

- **WHEN** a seller opens a DONE order document with a customer, one note, and three steps
- **THEN** the result shows "Pedido", the reason, the customer's legal name, CNPJ, and code, the note as text found in the document, and the three steps in order

#### Scenario: Other document

- **WHEN** the document type is OTHER
- **THEN** the result shows "Outro", the reason, and the steps, and offers no confirmation of an order or a contract

#### Scenario: Steps in Portuguese

- **WHEN** a DONE document has the steps READ `pedido.pdf (48213 bytes)`, `customer_lookup_cnpj` `["46042350000111"]` → `["C0086"]`, `customer_lookup_name` `["Eletro Agreste"]` → `[]`, `product_lookup_code` `"FIO-25"` → `["FIO-25"]`, `query_customers` with JSON input and output, an unknown tool, TOOL_REFUSED, NOTE, and CONCLUSION
- **THEN** the steps read, in order, "Leitura do documento" with "pedido.pdf"; "Busca do cliente pelo CNPJ" with "Buscado: 46.042.350/0001-11" and "Encontrado: C0086"; "Busca do cliente pelo nome" with "Buscado: Eletro Agreste" and "Nada encontrado"; "Busca do produto pelo código" with "Buscado: FIO-25" and "Encontrado: FIO-25"; "Consulta de clientes"; "Consulta do agente"; "Consulta recusada"; "Texto encontrado no documento" with the note; "Conclusão" with the summary
- **AND** no step shows "bytes", "{", "[", or a tool name

#### Scenario: Customer of another portfolio in the result

- **WHEN** a seller opens a DONE document whose customer is outside their portfolio, owned by "Rodrigo Albuquerque" (code "V002")
- **THEN** the customer shows "Fora da sua carteira" and "Carteira de outro vendedor", and neither "Rodrigo Albuquerque" nor "V002" appears

### Requirement: The person chooses the customer among the options

When a DONE document has no customer and has customer options, the result SHALL
list each option with legal name, CNPJ, code, and why it was offered, and let the
person choose one. Choosing saves the choice and the result SHALL then show the
chosen customer. A 409 MUST read "O cliente deste documento já foi escolhido."
and show the current document; a 422 MUST read "Este cliente não está entre as
opções.".

#### Scenario: Choosing an option

- **WHEN** a seller chooses the option with code C-102 and the API answers with that customer
- **THEN** the result shows customer C-102 and the options are no longer offered

#### Scenario: Customer already chosen

- **WHEN** the choice answers 409
- **THEN** the page reads "O cliente deste documento já foi escolhido." and shows the document as it now is

### Requirement: Failed triage states offer no confirmation

An UNREADABLE document SHALL read "Não foi possível ler este arquivo". A FAILED
document whose latest run error is "Limite de gasto de IA atingido" SHALL show
that message and say that the triage did not run. A FAILED document whose latest
run error starts with "Invalid AI answer:" (the model answered outside the
expected format twice, US-023) SHALL read "A leitura do documento falhou. Nada
foi gravado." and MUST NOT show the run's error text. Any other FAILED document
SHALL read "A análise deste documento falhou." and MUST NOT show the run's error
text. None of these states MUST offer a confirmation.

#### Scenario: Unreadable document

- **WHEN** the document is UNREADABLE
- **THEN** the detail reads "Não foi possível ler este arquivo" and no confirm button is shown

#### Scenario: AI spending limit reached

- **WHEN** the document is FAILED and its latest run error is "Limite de gasto de IA atingido"
- **THEN** the detail shows "Limite de gasto de IA atingido" and "A triagem não rodou.", without a confirm button

#### Scenario: AI answer outside the format

- **WHEN** the document is FAILED and its latest run error is "Invalid AI answer: answer: the answer is not JSON"
- **THEN** the detail reads "A leitura do documento falhou. Nada foi gravado.", the run error is not shown, and no confirm button is shown

#### Scenario: Other AI error

- **WHEN** the document is FAILED with the run error "Model not found"
- **THEN** the detail reads "A análise deste documento falhou." and "Model not found" is not shown

### Requirement: A document the person cannot see is not found

When the detail answers 404, or the address holds an invalid id, the page SHALL
read "Documento não encontrado" and offer the way back to the list.

#### Scenario: Another seller's document

- **WHEN** a seller opens `/triagem/77`, uploaded by another seller, and the API answers 404
- **THEN** the page reads "Documento não encontrado"

### Requirement: The seller reviews the order proposal

For a DONE order document with a proposal, the result SHALL list each proposed
item with its description, unit, quantity, product code, and the PDF excerpt it
came from (page and text). Every alert the API returns (customer not active,
total above the available limit, overdue receivables, inactive product, printed
price different from the ERP, duplicated product) SHALL be shown with its
Portuguese message, highlighted, above the items; a PRICE_DIFFERS alert SHALL
also be shown on the item with its product code (US-019). Items
marked for review SHALL stand out with their reason and SHALL let the person
type the product code and the quantity. Any item SHALL be removable; a removed
item SHALL stay visible as removed with "Desfazer" until confirmation. The
proposal total SHALL be shown in reais. Corrections MUST stay on the screen only:
leaving the page without confirming saves nothing.

#### Scenario: Items, excerpts, and alerts

- **WHEN** the proposal has two items and a PRICE_DIFFERS alert for the first item's product
- **THEN** each item shows its excerpt with the page, the alert message is shown above the items, and the first item also shows it

#### Scenario: Blocked customer with overdue receivables above the limit

- **WHEN** the proposal has the alerts CUSTOMER_NOT_ACTIVE, OVERDUE_RECEIVABLES, and CREDIT_LIMIT_EXCEEDED
- **THEN** the three messages are shown, highlighted, above the items

#### Scenario: Removing and restoring an item

- **WHEN** the seller removes a freight line and then chooses "Desfazer"
- **THEN** the line is back among the items to be confirmed

#### Scenario: Leaving without confirming

- **WHEN** the seller corrects a quantity and leaves the page
- **THEN** no request other than reads is made

### Requirement: A seller cannot build an order for another portfolio

When a DONE order document's customer is outside the reader's portfolio
(`outsidePortfolio` true, which the API never sends for the manager), the result
SHALL show the customer's legal name and code and "Carteira de outro vendedor",
never the name or the code of the seller who owns the portfolio (PM,
2026-12-09), SHALL read "Cliente de outra carteira: você não pode montar este
pedido", and SHALL show the proposed items read-only, without editing or
removal. "Confirmar e abrir o pedido" SHALL be shown disabled, and nothing SHALL
be sent. No credit limit, receivable, or credit data is shown (RN-08, backend
ADR 0015). The manager sees the same customer as any other.

#### Scenario: Seller opens another portfolio's order

- **WHEN** a seller opens a DONE order document whose customer is outside their portfolio, owned by "Rodrigo Albuquerque"
- **THEN** the result shows the customer's name and code, "Carteira de outro vendedor" without "Rodrigo Albuquerque", "Cliente de outra carteira: você não pode montar este pedido", read-only items, a disabled "Confirmar e abrir o pedido", and no credit data

#### Scenario: Manager opens the same order

- **WHEN** the manager opens the same document and the API marks the customer inside the portfolio
- **THEN** the order review is editable and "Confirmar e abrir o pedido" is enabled

### Requirement: An order document already confirmed is shown as confirmed

When the detail says the order proposal was confirmed (`orderConfirmedAt` not
null), the result SHALL read "Este documento já foi confirmado." with who
confirmed it and when (date and time in America/Recife), SHALL offer "Abrir
pedido" to `/pedidos/<orderId>` when the order still exists (`orderId` not
null) and no link when it does not, and SHALL show the items read-only, without
"Confirmar e abrir o pedido" (a PDF becomes an order only once).

#### Scenario: Confirmed order with its draft

- **WHEN** a seller opens an order document confirmed by "Carla Menezes" on 2026-12-08 10:15 (Recife) into order 310
- **THEN** the result reads "Este documento já foi confirmado.", "Carla Menezes", and "08/12/2026 às 10:15", "Abrir pedido" leads to `/pedidos/310`, and no confirm button or editable item is shown

#### Scenario: Confirmed order whose draft was removed

- **WHEN** the document was confirmed and `orderId` is null
- **THEN** the result reads "Este documento já foi confirmado." without "Abrir pedido"

### Requirement: Confirming the order opens the Draft order

"Confirmar e abrir o pedido" SHALL be offered for a DONE order document with a
customer that was not confirmed yet; it SHALL be enabled only when the customer
is in the reader's portfolio. When an item kept for confirmation has no product code or no
positive whole quantity, or every item was removed, confirming MUST NOT send
anything and MUST show which items are missing what. Otherwise it SHALL send the
kept items as corrected and, on success, open the Draft order on the new-order
screen. A 409 MUST read "Este documento já foi confirmado."; a 422 MUST read
"Não foi possível abrir o pedido. Confira os códigos dos produtos e as
quantidades."; a 404 MUST read "Documento não encontrado". After the answer,
success or refusal, the document detail SHALL be read again, so the document
shows who confirmed it and returning to it never offers the confirmation again.
When the order
document has no customer, the result SHALL read "Escolha o cliente antes de
abrir o pedido." if there are options, or "Cliente não identificado: não é
possível abrir este pedido pela triagem." if there are none.

#### Scenario: Confirmation blocked by items for review

- **WHEN** an item kept for confirmation still has no product code and the seller confirms
- **THEN** nothing is sent and the page shows that item as missing the product code

#### Scenario: Confirmation opens the order

- **WHEN** every kept item has a product code and a quantity and the API answers with order 310
- **THEN** the new-order screen opens order 310 as a Draft

#### Scenario: Returning after confirming

- **WHEN** the seller confirms order 310 and goes back to the document right away
- **THEN** the result reads "Este documento já foi confirmado." with who confirmed it, without "Confirmar e abrir o pedido" or editable items

#### Scenario: Already confirmed

- **WHEN** the confirmation answers 409 because someone else confirmed the document first
- **THEN** the page reads "Este documento já foi confirmado." with who confirmed it, no order is opened, and "Confirmar e abrir o pedido" is no longer offered

#### Scenario: Unknown product code

- **WHEN** the confirmation answers 422
- **THEN** the page reads "Não foi possível abrir o pedido. Confira os códigos dos produtos e as quantidades." and keeps the corrections

### Requirement: The manager saves the contract proposal

For a DONE contract document with a contract proposal, the result SHALL show a
form with number, customer code, start date, end date, notice days, automatic
renewal, payment terms in days, and minimum monthly volume in reais, filled with
the proposal. Dates SHALL always be shown and typed as dd/mm/aaaa, whatever the
browser language, including dates written out in words in the PDF (the API
sends them as calendar dates), and SHALL be sent as `YYYY-MM-DD`. When the end
date was computed from a term (`endDateComputed`), it SHALL carry "Data de fim
calculada". Fields marked for review SHALL stand out with their reason and PDF
excerpt, and an empty field marked for review SHALL itself be highlighted. An
amendment SHALL be announced as "Este contrato tem termo aditivo: valem a
vigência e as condições do aditivo mais recente".
When no customer was identified the customer code SHALL be typed. "Salvar
contrato" SHALL be offered only to the manager; when a required field is empty
or invalid, saving MUST NOT send anything and MUST show the field's problem. On
success the page SHALL read "Contrato salvo" and offer the contracts list, where
the contract appears. A 409 MUST read "Já existe um contrato com este número."; a
404 MUST read "Cliente não encontrado. Confira o código."; a 400 MUST read
"Confira os campos do contrato.". A seller SHALL see the proposal read-only with
"Somente a gerente pode salvar contratos." and no save button. When the API sends
no contract proposal, only the type, reason, customer, notes, and steps are
shown.

#### Scenario: Corrected end date is saved

- **WHEN** the manager changes the end date from 31/12/2026 to 30/06/2027 and saves, and the API answers 201
- **THEN** the page reads "Contrato salvo", the contract was sent with end date 2027-06-30, and the contracts list shows it

#### Scenario: Amendment notice and dates

- **WHEN** the contract proposal has an amendment, start date 2026-01-01, and end date 2026-12-31 computed from a term
- **THEN** the result shows "Este contrato tem termo aditivo: valem a vigência e as condições do aditivo mais recente", the dates as 01/01/2026 and 31/12/2026, and "Data de fim calculada"

#### Scenario: Invalid typed date

- **WHEN** the manager types 31/02/2027 as the end date and saves
- **THEN** nothing is sent and the end date reads "Informe a data de término."

#### Scenario: Empty field for review

- **WHEN** the number is null and marked for review
- **THEN** the number field is highlighted with its reason

#### Scenario: Seller sees it read-only

- **WHEN** a seller opens a DONE contract document with a proposal
- **THEN** the proposal is shown read-only with "Somente a gerente pode salvar contratos." and no "Salvar contrato"

#### Scenario: Duplicate number

- **WHEN** saving answers 409
- **THEN** the page reads "Já existe um contrato com este número." and keeps the form as typed

### Requirement: Errors are shown in Portuguese only

Every error from the API (400, 404, 409, 422, server, or network) SHALL be shown
with a Brazilian Portuguese message; the API's own text MUST NOT be shown. A 401
SHALL follow the existing expired-session flow.

#### Scenario: English detail is hidden

- **WHEN** a request answers 422 with the detail "An item is still for review"
- **THEN** the page shows only its Portuguese message

### Requirement: An "Outro" document can be forwarded from the result

For a DONE document of type OTHER whose detail carries a valid `other` block
(backend F24), the result SHALL show the F24 forward block after the type and
the reason and before the steps: the summary, "Financeiro" and "Gerente" with
the suggested destination selected and its reason, an optional note, and
"Encaminhar" (US-024). After a forward, or a 409, the document SHALL be read
again, so the block shows "Encaminhado para [Financeiro|Gerente] por [nome] em
[data e hora]" without the form; after a 409, "Este documento já foi
encaminhado." SHALL stay next to that text (2026-12-10). Opening another document SHALL start from that
document's own suggestion. ORDER and CONTRACT documents SHALL NOT show the
block; an OTHER document without a result (unreadable, failed, or processing)
SHALL show only its state message; a detail without a valid `other` SHALL show
no block.

#### Scenario: Suggested destination preselected

- **WHEN** a seller opens a DONE OTHER document whose suggestion is MANAGER
- **THEN** the result shows the summary, "Gerente" selected, and the suggestion's reason

#### Scenario: Switch and forward

- **WHEN** the person selects "Financeiro", writes a note, and activates "Encaminhar"
- **THEN** `POST /documents/:id/forward` carries `{ to: "FINANCE", note }`
- **AND** the document is read again and the result shows "Encaminhado para Financeiro por" with the name and the date, without the form

#### Scenario: Already forwarded

- **WHEN** the OTHER document's `other.forwarded` is set
- **THEN** the result shows to whom, by whom and when, and no form

#### Scenario: Forward conflict

- **WHEN** the forward answers 409 because someone else forwarded it first
- **THEN** the document is read again and the result shows "Este documento já foi encaminhado." next to "Encaminhado para" with the name and the date, without the form

#### Scenario: Another document starts from its own suggestion

- **WHEN** the person selects "Financeiro" on an OTHER document suggested to MANAGER and then opens another OTHER document suggested to MANAGER
- **THEN** "Gerente" is selected on the second document

#### Scenario: No block for orders, contracts, and unreadable documents

- **WHEN** the document is an ORDER or a CONTRACT, or an OTHER document that is UNREADABLE
- **THEN** the result shows no forward block

### Requirement: The flow works at 390 px and by keyboard

At 390 px wide the list, the detail, the order review, and the contract form
MUST NOT scroll horizontally, every field SHALL have a label, and every action
SHALL be reachable and usable by keyboard, with AA contrast.

#### Scenario: Whole flow by keyboard at 390 px

- **WHEN** a seller uploads, opens the result, corrects an item, and confirms using only the keyboard on a 390 px screen
- **THEN** every step is reachable, the page never scrolls horizontally, and axe reports no violation

#### Scenario: Forwarding an "Outro" document by keyboard at 390 px

- **WHEN** a seller opens a DONE OTHER document on a 390 px screen using only the keyboard
- **THEN** Tab reaches the destination, an arrow key switches it, Tab reaches the note and then "Encaminhar", and Enter forwards
- **AND** the confirmation text appears, the page never scrolls horizontally, and axe reports no violation
