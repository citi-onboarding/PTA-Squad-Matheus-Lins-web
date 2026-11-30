## Purpose

This capability defines the observable F04 visual behavior for the commercial customer record at narrow and wide portal widths.

## ADDED Requirements

### Requirement: CR-01 Display supplied commercial information

The customer record SHALL present the Clientes breadcrumb, customer name, customer status badge, code, CNPJ, segment, city and state, seller, ERP status, credit limit, outstanding balance, overdue balance and prominent available credit. The financial summary SHALL include the supplied available balance. Values SHALL use BRL formatting from integer cents (US-004, RN-01, RN-13).

#### Scenario: Active customer

- **WHEN** an active customer record with finance data is displayed
- **THEN** each confirmed field is readable, available credit is prominent with a supplied utilization indicator, and the signed-in context and ERP sync information remain available when supplied

#### Scenario: Missing amount

- **WHEN** a confirmed amount is unavailable in the supplied record
- **THEN** the presentation indicates unavailable data and distinguishes it from zero

### Requirement: CR-02 Explain customer restrictions

The customer record SHALL emphasize blocked or inactive status and show the supplied reason New order is unavailable. The record SHALL consume access decisions supplied by its caller (US-004, RN-02, RN-08).

#### Scenario: Blocked or inactive customer

- **WHEN** a blocked or inactive fixture is displayed
- **THEN** status is explicit and the unavailable New order action has a visible reason

#### Scenario: Denied access

- **WHEN** the supplied context denies access to the record
- **THEN** the denial is explicit and protected content and actions are absent

#### Scenario: Record action affordances

- **WHEN** a supplied customer record can be displayed
- **THEN** Atualizar do ERP, Novo pedido and Subir documento na triagem are labelled and retain any supplied action availability

### Requirement: CR-03 Expose overdue, risk and freshness information

The customer record SHALL retain supplied overdue titles and their value, due date and days late, and supplied churn band, reason and calculation date. For supplied ERP data it SHALL show the last successful sync date and time (US-002, US-004, RN-13, RN-20). If the caller supplies a failed-refresh state with a previous snapshot, the record SHALL communicate that the displayed data is stale (US-003, Should).

#### Scenario: Overdue titles and risk

- **WHEN** the record has overdue titles and calculated churn risk
- **THEN** overdue records are labelled with their value, due date and days late, and risk includes the supplied band, plain-language message, last purchase date and calculation date

#### Scenario: Already synchronized data

- **WHEN** the record supplies the last successful ERP sync date and time
- **THEN** the timestamp is visible and distinguishable from record data

#### Scenario: Supplied failed refresh

- **WHEN** the record is supplied with a failed-refresh state and last available data
- **THEN** the user can distinguish the refresh failure from the retained data and see the supplied timestamp

#### Scenario: Customer orders in the portal

- **WHEN** the supplied customer record includes portal orders
- **THEN** the record presents them in a separate customer orders section and retains order number, date, status and amount at both widths

#### Scenario: No overdue titles

- **WHEN** the supplied record has no overdue titles
- **THEN** the Títulos vencidos section reports “Nenhum título vencido.”

### Requirement: CR-04 Preserve the record at narrow and wide widths

The customer record SHALL preserve confirmed information and permitted actions at 390 CSS px and wide desktop, support labelled and keyboard-operable controls and meet applicable WCAG AA criteria (PRD §§8 and 10.1, US-004).

#### Scenario: Record reflow

- **WHEN** the same customer fixture, including long values and labels, is viewed at 390 CSS px or wide desktop
- **THEN** confirmed fields and available actions remain readable and reachable without horizontal page scrolling

#### Scenario: Keyboard and focus

- **WHEN** the approved record actions are traversed by keyboard
- **THEN** control names and visible focus are available in a meaningful order and overlays respect the applicable keyboard behavior
