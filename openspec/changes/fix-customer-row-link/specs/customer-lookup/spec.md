## MODIFIED Requirements

### Requirement: A result opens the customer record

Activating a result with a pointer, a touch, or the keyboard MUST open `/clientes/:code` with the customer record. On a wide screen, a pointer click anywhere on a result row MUST open that customer's record, as the whole card does at 390 px. Each result MUST stay a single link named by the legal name, reached once with Tab, and it MUST keep opening in a new tab with the browser's new-tab gestures.

#### Scenario: Open the record

- **WHEN** a seller activates the result of customer C0016
- **THEN** the portal shows `/clientes/C0016` with that customer's record

#### Scenario: Click anywhere on a wide-screen row

- **WHEN** a seller on a 1280 px screen clicks the CNPJ cell of the row of customer C0016
- **THEN** the portal shows `/clientes/C0016` with that customer's record

#### Scenario: One link per row

- **WHEN** the results table lists customers on a wide screen
- **THEN** each row has exactly one link, named by the customer's legal name
