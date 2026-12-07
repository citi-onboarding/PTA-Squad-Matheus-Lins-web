## Purpose

Lets managers see the customers at risk of stopping buying and which seller to
chase, and lets sellers see a customer's risk and record their contact (F27,
US-004, US-027, RN-08, RN-13).

## ADDED Requirements

### Requirement: Managers and finance open Clientes em risco

The menu MUST offer "Clientes em risco" to managers and finance and MUST NOT
offer it to sellers or administrators. Opening `/clientes-em-risco` SHALL show
the page to managers and finance. A seller or an administrator opening it MUST
see "Você não tem acesso a esta página", and the portal MUST NOT request the
customers at risk for them.

#### Scenario: Menu entry by role

- **WHEN** a manager, finance, a seller, or an administrator opens the portal
- **THEN** the menu shows "Clientes em risco" only to the manager and finance

#### Scenario: Seller is refused

- **WHEN** a seller opens `/clientes-em-risco`
- **THEN** the page reads "Você não tem acesso a esta página" and no request for the customers at risk is made

### Requirement: The list shows each customer at risk with its follow-up data

The page SHALL list the customers the API returns, in the order returned
(highest risk first). Each item SHALL show the customer legal name and code;
the seller as name and code, only once when the name equals the code (the ERP
uses the seller name as its code), or only the code when the API sends no
name; the
band as "Alto", "Médio", or "Baixo"; the main reason; the last purchase date,
or "Sem compras" when there is none; the revenue of the last 12 months in
reais (`R$ 1.234,56`); and the last contact with its date and time, who
recorded it, and its note, or "Sem contato registrado" when there is none.
Dates and times SHALL be shown in the America/Recife time zone. The model's
probability MUST NOT be shown.

#### Scenario: Items in the order returned with every field

- **WHEN** the manager opens Clientes em risco and the API returns a HIGH customer of seller V01 "Patrícia" with a last purchase, R$ 12.345,67 of revenue, and a contact by "Patrícia" with a note, followed by a MEDIUM customer
- **THEN** the HIGH customer appears first with its name, code, "Patrícia" and V01, "Alto", the reason, the purchase date, "R$ 12.345,67", and the contact date, time, author, and note, and the MEDIUM customer appears second with "Médio"

#### Scenario: Missing purchase, contact, and seller name

- **WHEN** the API returns a customer with no last purchase, no last contact, revenue 0, and seller V02 with no name
- **THEN** its item shows "Sem compras", "Sem contato registrado", "R$ 0,00", and the seller as V02

#### Scenario: Seller whose name is the code

- **WHEN** the API returns a customer whose seller has code "Patrícia Lins" and name "Patrícia Lins"
- **THEN** its item shows the seller as "Patrícia Lins", without repeating it

### Requirement: The band selector chooses which bands are listed

The page SHALL offer a band selector with "Alto e médio", "Alto", "Médio", and
"Baixo". "Alto e médio" SHALL be selected by default and SHALL list the
customers the API returns without a band. Each other option SHALL list only
the customers of that band. The selected band SHALL be kept in the address, so
reloading the page keeps it.

#### Scenario: High and medium by default

- **WHEN** the manager opens Clientes em risco with no band in the address
- **THEN** the selector shows "Alto e médio" and the list shows the customers the API returns without a band filter

#### Scenario: Low band on request

- **WHEN** the manager selects "Baixo"
- **THEN** the list shows only the customers the API returns for the LOW band

### Requirement: Seller and segment filters narrow the list

The page SHALL offer a seller filter and a segment filter. Their options SHALL
be the distinct sellers and segments of the customers listed for the selected
band without seller or segment filters, each with an "all" option selected by
default. Each seller option SHALL read as the seller reads in the list. Choosing a seller, a segment, or both SHALL list only the customers
that match every chosen filter and the selected band. The chosen filters SHALL
be kept in the address.

#### Scenario: Options from the loaded customers

- **WHEN** the manager opens Clientes em risco and the listed customers belong to sellers V01 and V02 and to segments Construtora and Varejo
- **THEN** the seller filter offers V01 and V02 and the segment filter offers Construtora and Varejo, besides "all"

#### Scenario: Filter by seller and segment

- **WHEN** the manager chooses seller V01 and segment Construtora
- **THEN** the list shows only the V01 customers of segment Construtora, in the order the API returns them

#### Scenario: Filters survive a reload

- **WHEN** the manager has chosen the band "Alto", seller V01, and segment Varejo, and reloads the page
- **THEN** the same band, seller, and segment are selected and the list matches them

### Requirement: The list explains empty results and failures

When no customer is listed, the page SHALL read "Nenhum cliente em risco no
momento." if no seller or segment filter is chosen and the band is "Alto e
médio", and "Nenhum cliente encontrado com esses filtros." otherwise. When the
list cannot be loaded, the page SHALL read "Não foi possível carregar os
clientes em risco." with "Tentar de novo", which asks the API again. An expired
session SHALL return to the sign-in page.

#### Scenario: Nothing at risk

- **WHEN** the manager opens Clientes em risco and the API returns no customers
- **THEN** the page reads "Nenhum cliente em risco no momento."

#### Scenario: No match for the filters

- **WHEN** the manager chooses seller V01 and the API returns no customers
- **THEN** the page reads "Nenhum cliente encontrado com esses filtros."

#### Scenario: Load failure and retry

- **WHEN** the listing fails with a server error and the manager selects "Tentar de novo" after the API recovers
- **THEN** the error message and the button appear first, and the list appears after the retry

#### Scenario: Expired session

- **WHEN** the manager opens Clientes em risco and the listing answers that the session expired (401)
- **THEN** the portal returns to the sign-in page and does not read "Não foi possível carregar os clientes em risco."

### Requirement: The manager records a contact from the list

Each item SHALL offer "Marcar contato" to the manager and MUST NOT offer it to
finance. It SHALL let the manager add an optional note of up to 500
characters and confirm. A note over 500 characters MUST NOT be sent, and the
field SHALL say that the note can have up to 500 characters. After the API
accepts the contact, the item SHALL show the new last contact with its date,
time, and who recorded it. When the API answers that the customer is not
found, the portal SHALL read "Este cliente não está mais disponível para
você."; on any other failure it SHALL read "Não foi possível registrar o
contato. Tente de novo." and keep the typed note so the manager may confirm
again. The API's own error text MUST NOT be shown.

#### Scenario: Contact with a note

- **WHEN** the manager marks the contact of a listed customer with the note "Ligou, vai comprar na semana que vem" and the API accepts it
- **THEN** the item shows the contact date and time, the manager's name, and the note

#### Scenario: Contact without a note

- **WHEN** the manager marks the contact of a listed customer without a note and the API accepts it
- **THEN** the item shows the contact date and time and the manager's name, with no note

#### Scenario: Note too long

- **WHEN** the manager types a note of 501 characters
- **THEN** the contact is not sent and the field says that the note can have up to 500 characters

#### Scenario: Failure keeps the note

- **WHEN** the manager marks a contact with a note and the API answers with a server error
- **THEN** the portal reads "Não foi possível registrar o contato. Tente de novo." and the note is still filled in

#### Scenario: Customer no longer available

- **WHEN** the manager marks a contact and the API answers not found
- **THEN** the portal reads "Este cliente não está mais disponível para você."

#### Scenario: Finance sees no action

- **WHEN** finance opens Clientes em risco
- **THEN** the list shows every field, including the last contact, and no "Marcar contato"

### Requirement: The customer record shows the churn risk

When the customer detail carries a risk calculation, the customer record SHALL
show a risk block with the band ("Alto", "Médio", or "Baixo"), the main reason,
and the calculation date, for any band and any role that opens the record. When
the customer has no calculation, the record MUST NOT show a risk block. A
refreshed record (F03) SHALL show the risk the refreshed detail carries.

#### Scenario: High risk

- **WHEN** a seller opens the record of a customer whose detail carries band HIGH, a reason, and a calculation on 2026-12-01
- **THEN** the record shows "Alto", the reason, and the date 01/12/2026

#### Scenario: Low risk

- **WHEN** a seller opens the record of a customer whose detail carries band LOW
- **THEN** the record shows the risk block with "Baixo", the reason, and the calculation date

#### Scenario: No calculation

- **WHEN** a user opens the record of a customer whose detail carries no risk
- **THEN** the record shows no risk block

### Requirement: The seller records a contact from the customer record

The risk block SHALL offer "Marcar contato" to sellers and MUST NOT offer it
to managers or finance. It SHALL accept an optional note with the same limit,
messages, and failure behavior as the list. After the API accepts the contact,
the block SHALL show "Contato registrado em <date> às <time>." with the date
and time the API returned. That confirmation is not kept after the record is
opened again.

#### Scenario: Seller records a contact

- **WHEN** a seller opens the record of a customer at high risk, marks the contact, and the API accepts it at 2026-12-06 14:30 in Recife
- **THEN** the block shows "Contato registrado em 06/12/2026 às 14:30."

#### Scenario: Manager and finance see no action

- **WHEN** a manager or finance opens the record of a customer at risk
- **THEN** the risk block shows the band, the reason, and the date, and no "Marcar contato"

### Requirement: The list and the record fit every width and the keyboard

At 390, 768, 1024, and 1280 px the page and the record MUST NOT scroll
horizontally. Below 1280 px the list SHALL show each customer as a card with
every field and its action, and from 1280 px as a table: with the portal menu
beside the content, seven columns and the action do not fit a 1024 px screen. The filters, "Marcar contato",
the note field, and its confirmation MUST be labelled and usable with the
keyboard alone, and the page MUST pass an automated accessibility check.

#### Scenario: Narrow screen

- **WHEN** the manager opens Clientes em risco at 390 px
- **THEN** the customers appear as cards with every field and no horizontal scrolling

#### Scenario: Laptop screen beside the menu

- **WHEN** the manager opens Clientes em risco at 1024 px
- **THEN** the customers appear as cards, without horizontal scrolling and without words broken inside a squeezed table

#### Scenario: Keyboard only

- **WHEN** the manager uses only the keyboard to choose a filter, open "Marcar contato", type a note, and confirm
- **THEN** every step works and the focus stays visible
