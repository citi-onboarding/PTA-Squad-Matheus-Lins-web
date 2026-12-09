## Purpose

Gives the commercial manager and finance, in the portal, the weekly report
ready to read: the week's revenue and its comparison with the previous week,
revenue by seller and by state, and the customers with overdue receivables
(US-013, US-014).

## ADDED Requirements

### Requirement: Only the manager and finance open the dashboard

The page `/painel` SHALL show the commercial dashboard to the manager and to
finance (PRD 10.1). A seller or the administrator opening `/painel` SHALL see
"Você não tem acesso a esta página" and no number, and an API answer of 403 to
the revenue or to the overdue list SHALL show the same message.

#### Scenario: Manager

- **WHEN** the manager opens `/painel`
- **THEN** the page "Painel" shows the dashboard

#### Scenario: Finance

- **WHEN** finance opens `/painel`
- **THEN** the page shows the dashboard

#### Scenario: Seller

- **WHEN** a seller opens `/painel`
- **THEN** the page shows "Você não tem acesso a esta página" and no revenue

#### Scenario: API refuses

- **WHEN** the API answers 403 to the revenue or to the overdue list
- **THEN** the page shows "Você não tem acesso a esta página"

### Requirement: The week's revenue and its comparison

The dashboard SHALL show, for the chosen week (the current week when none is
chosen), the Monday-to-Sunday dates of the week, the total revenue in reais
(RN-13, RN-17), the difference from the previous week in reais with its sign,
the variation in percent with one decimal place, and the date and time of the
last ERP synchronization in Recife time. When the previous week had no revenue,
the dashboard SHALL show the difference in reais and say there is no basis for
a percentage. When there was never a synchronization, it SHALL say so.

#### Scenario: Current week

- **WHEN** the manager opens the dashboard
- **THEN** she sees the current week's dates, its revenue, the comparison with the previous week in R$ and in %, and the time of the last update

#### Scenario: Previous week without revenue

- **WHEN** the previous week had no revenue
- **THEN** the comparison shows the difference in R$ and no percentage, and the note "Sem base para %" fits on one line

#### Scenario: Never synchronized

- **WHEN** the API reports no synchronization
- **THEN** the dashboard says the ERP has not been synchronized yet

### Requirement: Choosing another week

The manager SHALL be able to go to the previous week, to the next week up to
the current week, and to the week of any chosen date up to today. Every number
of the revenue (total, comparison, sellers, states) SHALL then be that week's,
and the chosen week SHALL be kept in the page address, so a reload or an error
keeps it. A week after the current one given in the address SHALL be ignored
and the current week shown. While a week loads or fails, the week controls
SHALL stay on the page with the focus where it was, and a typed date SHALL be
taken only once its year has four digits, so a date can be typed by keyboard.

#### Scenario: Previous week

- **WHEN** the manager goes to the previous week
- **THEN** the dates, the total, the comparison, and the seller and state tables are that week's

#### Scenario: A chosen date

- **WHEN** the manager chooses a date
- **THEN** the dashboard shows the Monday-to-Sunday week of that date

#### Scenario: No week after the current one

- **WHEN** the dashboard shows the current week
- **THEN** going to the next week is not offered

#### Scenario: Reload

- **WHEN** the manager reloads the page after choosing a week
- **THEN** the dashboard shows the same week

#### Scenario: Future week in the address

- **WHEN** the address asks for a week after the current one
- **THEN** the dashboard shows the current week

#### Scenario: Focus stays on the week control

- **WHEN** the manager goes to the previous week by keyboard
- **THEN** the focus stays on "Semana anterior" while and after that week loads

#### Scenario: Typing a date

- **WHEN** the manager types a date in "Escolher semana" and the field reports a year with fewer than four digits on the way
- **THEN** no week is asked for that partial year, and the field keeps the focus until the date is complete

### Requirement: Revenue by seller and by state

The dashboard SHALL show the chosen week's revenue by seller and by state, in
reais, from the largest revenue to the smallest. A week without revenue SHALL
show a message instead of empty tables.

#### Scenario: Sellers and states

- **WHEN** the week has revenue for several sellers and states
- **THEN** both tables list them from the largest revenue to the smallest

#### Scenario: Week without revenue

- **WHEN** the chosen week has no revenue
- **THEN** the dashboard says there was no revenue in that week

### Requirement: Overdue customers with a seller filter

The dashboard SHALL list the customers with overdue receivables (US-014,
RN-01), each with its name, code, seller, overdue amount in reais, number of
overdue receivables, and most days late, from the most days late to the
fewest. A filter SHALL show only one seller's customers or all of them. Opening
a customer SHALL go to its customer record, which shows its overdue
receivables. Without overdue customers, the dashboard SHALL say so.

#### Scenario: Most days late first

- **WHEN** the manager reads "Clientes em atraso"
- **THEN** each customer shows the overdue amount, the most days late, and the seller, the most days late first

#### Scenario: Filter by seller and open a customer

- **WHEN** the manager filters by a seller and opens one of the customers
- **THEN** only that seller's customers were listed, and the customer record opens with its overdue receivables

#### Scenario: No overdue customer

- **WHEN** no customer has an overdue receivable
- **THEN** the block says there are no overdue customers

### Requirement: Loading and failure

While the data loads, the dashboard SHALL show a loading indicator. When a
request fails, the affected block SHALL show the error message with "Tentar de
novo", and the chosen week SHALL be kept.

#### Scenario: Loading

- **WHEN** the revenue and the overdue list are still loading
- **THEN** the dashboard shows a loading indicator for each

#### Scenario: Revenue fails

- **WHEN** the revenue request fails for a chosen week
- **THEN** the dashboard shows the error and "Tentar de novo", and retrying shows that same week

#### Scenario: Overdue list fails

- **WHEN** the overdue request fails
- **THEN** the overdue block shows the error and "Tentar de novo"

### Requirement: The dashboard works on a phone and by keyboard

At 390, 768, and 1280 px the page SHALL have no horizontal scrolling and no
axe violation, the tables SHALL become labelled cards on a phone, and every
control SHALL be reachable and usable by keyboard.

#### Scenario: 390 px

- **WHEN** the manager uses the dashboard at 390 px
- **THEN** there is no horizontal scrolling and no axe violation

#### Scenario: Keyboard

- **WHEN** the manager uses only the keyboard, moving with Tab and acting with Enter and the arrow keys
- **THEN** she can change the week, filter by seller, and open a customer
