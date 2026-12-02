## Purpose

Lets the seller find a customer of their portfolio and see at once whether the customer can buy and how much, from the portal API, on a phone or a computer (F04, US-004, RN-01, RN-02, RN-08, RN-13).

## ADDED Requirements

### Requirement: Customers are searched by name, code, or CNPJ

The portal SHALL offer at `/clientes` a labelled search field for part of the legal name, the code, or the CNPJ with or without punctuation. It MUST open with the whole portfolio the API returns, MUST search as the user types, 300 ms after the last change of the field, and at once on Enter or the Buscar button, and MUST keep the term in the URL as `q`, replacing the previous term instead of adding a browser history entry per change. Clearing the field MUST list the whole portfolio again without Enter. While the next results load, the previous results MUST stay on screen with the visible status "Atualizando resultados…", and the focus MUST stay in the field. Each result MUST show code, legal name, CNPJ, city/state, status, and available limit in reais; the Vendedor column MUST appear only for manager and finance. From 1280 px wide the results MUST be a semantic table with column headers and the legal name as the link to the record; below 1280 px they MUST be labelled cards with the same fields (DESIGN.md "Responsive table/list"; the seven columns need that width beside the sidebar). Neither layout may scroll the page horizontally. In the cards, the fields MUST flow into as many columns as fit the card (one column at 320 px), and a CNPJ MUST never be split across lines. A negative available limit MUST be highlighted as an alert in both layouts, with the visible text "Acima do limite" next to the amount, so it is not conveyed by color alone.

#### Scenario: Initial portfolio

- **WHEN** a seller opens `/clientes` without a term
- **THEN** the portal requests the customers without `q` and lists the whole portfolio

#### Scenario: Search while typing

- **WHEN** a seller types "Garanhuns" in the search field and does not press Enter
- **THEN** after the pause the API receives `q=Garanhuns`, the URL holds `?q=Garanhuns` without a new history entry, and the field keeps the focus
- **AND** the API is not called once per typed character

#### Scenario: Clearing the search

- **WHEN** the page shows the results of "Garanhuns" and the seller clears the field without pressing Enter
- **THEN** the portal requests the customers without `q`, removes `q` from the URL, and lists the whole portfolio

#### Scenario: Previous results stay while the next load

- **WHEN** a seller types a new term while the results of the previous term are on screen and the API has not answered yet
- **THEN** the previous results stay on screen with the status "Atualizando resultados…"
- **AND** the new results replace them when the API answers

#### Scenario: CNPJ on one line in the cards

- **WHEN** the results are cards at 320 px and at 768 px wide
- **THEN** each CNPJ is on a single line and the page has no horizontal scroll

#### Scenario: Seller searches by part of the name

- **WHEN** a seller submits "Garanhuns"
- **THEN** the API receives `q=Garanhuns` and the page lists only the customers the API returned for the seller's portfolio
- **AND** each result shows code, legal name, CNPJ, city/state, status, and available limit in reais

#### Scenario: Search by CNPJ with punctuation

- **WHEN** a seller submits "46.042.350/0001-11"
- **THEN** the API receives that term unchanged and the matching customer is listed

#### Scenario: Seller column for manager and finance

- **WHEN** a manager or a finance user sees the results
- **THEN** each result shows the Vendedor
- **AND** a seller does not see the Vendedor column

#### Scenario: Results as a table on a wide screen

- **WHEN** a manager sees the results on a screen at least 1280 px wide
- **THEN** they are a table with the headers Razão social, Código, CNPJ, Cidade/UF, Status, Limite disponível, and Vendedor, one row per customer
- **AND** for a seller the table has no Vendedor header

#### Scenario: Negative available limit in the results

- **WHEN** the results include a customer whose available limit is -200000 cents, as cards or as a table
- **THEN** its available limit "-R$ 2.000,00" is shown in the alert color with the text "Acima do limite"
- **AND** a customer with a positive available limit has neither the alert color nor that text

#### Scenario: No match

- **WHEN** the API returns no customer
- **THEN** the page shows "Nenhum cliente encontrado"

#### Scenario: Search fails

- **WHEN** the search request fails for a network or server reason
- **THEN** the page shows an error with a "Tentar de novo" button that repeats the search

### Requirement: A result opens the customer record

Activating a result with a pointer, a touch, or the keyboard MUST open `/clientes/:code` with the customer record.

#### Scenario: Open the record

- **WHEN** a seller activates the result of customer C0016
- **THEN** the portal shows `/clientes/C0016` with that customer's record

### Requirement: The record shows status, details, and credit in reais

The record SHALL show the legal name, the status highlighted as Ativo, Bloqueado, or Inativo (with text, not color alone), code, CNPJ, segment, city/state, and seller, and a credit box with limit, open, overdue, and available amounts formatted as `R$ 1.234,56`, the line "limite − em aberto − vencido = disponível", and a usage bar with the visible percentage of the limit in use (DESIGN.md "Credit/value box"). The percentage MUST show the real value above 100 (only the bar is capped), and a zero limit with debt MUST show "Sem limite de crédito" instead of a percentage. A negative available limit MUST be shown as an alert.

#### Scenario: Active customer with credit

- **WHEN** the record of an ACTIVE customer with limit 1000000, open 500000, and overdue 250000 cents loads
- **THEN** it shows status "Ativo", limit "R$ 10.000,00", open "R$ 5.000,00", overdue "R$ 2.500,00", and available "R$ 2.500,00", and "75% do limite utilizado"

#### Scenario: Negative available limit

- **WHEN** the record of a customer with limit 1000000, open 900000, and overdue 300000 cents loads
- **THEN** the available amount "-R$ 2.000,00" is shown in the alert color with an alert that the customer is above the limit
- **AND** the usage reads "120% do limite utilizado" while the bar is full

#### Scenario: Zero credit limit with debt

- **WHEN** the record of a customer with limit 0 and open 100000 cents loads
- **THEN** the usage reads "Sem limite de crédito" instead of a percentage and the bar is full

### Requirement: Novo pedido follows the customer status

Novo pedido MUST be offered only to roles that create orders (seller and manager, PRD 4.2); finance MUST NOT see it. It MUST be enabled only for an Ativo customer and open the provisional `/pedidos/novo?cliente=<code>` page. For a Bloqueado or Inativo customer, the status MUST be highlighted and Novo pedido MUST be disabled with a visible reason linked to the button.

#### Scenario: Blocked customer

- **WHEN** the record of a BLOCKED customer loads
- **THEN** the status "Bloqueado" is highlighted and Novo pedido is disabled with the reason "Cliente bloqueado: novos pedidos não são permitidos."

#### Scenario: Inactive customer

- **WHEN** the record of an INACTIVE customer loads
- **THEN** the status "Inativo" is highlighted and Novo pedido is disabled with the reason "Cliente inativo: novos pedidos não são permitidos."

#### Scenario: Active customer

- **WHEN** the record of an ACTIVE customer loads
- **THEN** Novo pedido is enabled and leads to `/pedidos/novo?cliente=<code>`

#### Scenario: Finance opens a record

- **WHEN** a finance user opens the record of an ACTIVE customer
- **THEN** no Novo pedido control is shown

### Requirement: The record lists overdue receivables

The record SHALL list each overdue receivable with number, installment, due date, days overdue, and amount in reais, and MUST say "Nenhum título vencido" when there is none.

#### Scenario: Customer with overdue receivables

- **WHEN** the record of a customer with an overdue receivable due 2026-11-20 of 250000 cents and 10 days overdue loads
- **THEN** the list shows its number, installment, "20/11/2026", "10 dias", and "R$ 2.500,00"

#### Scenario: No overdue receivable

- **WHEN** the customer has no overdue receivable
- **THEN** the record shows "Nenhum título vencido"

### Requirement: Record errors are explained

The record MUST show a loading state while it loads, "Você não tem acesso a este cliente" on 403, "Cliente não encontrado" on 404, and an error with "Tentar de novo" on any other failure.

#### Scenario: Another seller's customer

- **WHEN** the API answers 403 to the record
- **THEN** the page shows "Você não tem acesso a este cliente"

#### Scenario: Unknown customer

- **WHEN** the API answers 404 to the record
- **THEN** the page shows "Cliente não encontrado"

#### Scenario: Network failure

- **WHEN** the record request fails for a network or server reason
- **THEN** the page shows an error with "Tentar de novo", which repeats the request

### Requirement: Customer data is never shown to the next session of the same tab

Search results and records MUST be cached per session, not per user id, so that a new sign-in in the same browser tab never reuses customers loaded by a previous session, even while they are still fresh and even when the same user returns with another role (RN-08). Sair MUST discard every cached API response.

#### Scenario: Another user signs in on the same tab

- **WHEN** a seller has loaded the customer search and the session changes to another user in the same tab
- **THEN** the portal requests the customers again for the new user instead of reusing the previous results

#### Scenario: Same user returns with another role

- **WHEN** a user has loaded the search and a record as manager, signs out, and signs in again with the same user id as a seller
- **THEN** the portal requests the search and the record again for the new session, so a customer outside the seller's portfolio is no longer listed and its record answers 403

#### Scenario: New session without Sair

- **WHEN** a session ends without Sair, for example with a 401, and the same user signs in again with another role while the previous results are still cached
- **THEN** the portal requests the search again for the new session instead of reusing the previous results

### Requirement: Search and record are usable at 390 px and with the keyboard

The search and the record MUST have no horizontal scroll at 390 px, labelled controls, full keyboard use, and no automatically detectable WCAG 2.1 AA violation. Submitting a search MUST keep the focus in the search field, so that Tab continues from there to the results.

#### Scenario: Keyboard search and record on mobile and desktop

- **WHEN** a user at 390 px and at desktop width types a term, presses Enter, reaches a result with Tab, and opens it with Enter
- **THEN** the focus stays in the search field after Enter, the record opens, no automatically detectable accessibility violation is found, and the page has no horizontal scroll
