## ADDED Requirements

### Requirement: The record shows when its data was last confirmed

The customer record SHALL show "Dados de [data] às [hora]" from the customer's
`lastUpdatedAt`, in America/Recife, formatted as `dd/mm/aaaa às hh:mm`
(F03, US-003).

#### Scenario: Data time on load

- **WHEN** a seller opens the record of a customer whose `lastUpdatedAt` is 2026-11-30T17:00:00Z
- **THEN** the record shows "Dados de 30/11/2026 às 14:00"

### Requirement: The record can be refreshed from the ERP

The customer record SHALL offer an "Atualizar" button. Activating it SHALL send
one `POST /customers/:code/refresh` and, when it answers 200, SHALL show the
refreshed status, details, and credit and "Atualizado em [data] às [hora]" from
the refreshed `lastUpdatedAt`, and SHALL keep "Atualizado em" for the rest of the visit, also while or after a later refresh runs or fails. While the refresh is in progress the button SHALL
keep its accessible name, report that it is busy, and MUST NOT send a second
request (F03, US-003, RN-01).

#### Scenario: Successful refresh

- **WHEN** the seller activates Atualizar and the API answers the refreshed customer with available limit R$ 1.000,00, status BLOCKED, and `lastUpdatedAt` 2026-12-02T15:08:00Z
- **THEN** the record shows "Bloqueado", the available limit R$ 1.000,00, and "Atualizado em 02/12/2026 às 12:08"

#### Scenario: Refresh again after a successful refresh

- **WHEN** a refresh succeeded with `lastUpdatedAt` 2026-12-02T15:08:00Z and the seller activates Atualizar again
- **THEN** while the API has not answered, the record keeps showing "Atualizado em 02/12/2026 às 12:08"
- **AND** when that refresh answers 503, the record still shows "Atualizado em 02/12/2026 às 12:08" next to the failure message

#### Scenario: Refresh in progress

- **WHEN** the seller activates Atualizar and the API has not answered yet
- **THEN** the Atualizar button is reported as busy and keeps its name
- **AND** activating it again sends no second refresh request

### Requirement: A failed refresh keeps the record and explains

When the refresh answers 503, which the API also uses when the ERP usage limit
is reached (RN-15), or fails in any other way except 401, 403, and 404, the
record SHALL stay on screen and show "Não foi possível atualizar agora.
Mostrando dados de [data e hora]" with the `lastUpdatedAt` of the customer data
on screen, so the time shown always describes the values shown, also when the
problem body carries another time. When it
answers 403 or 404, the record SHALL be replaced by "Você não tem acesso a este
cliente" or "Cliente não encontrado". A 401 SHALL follow the existing session
rule and show sign-in.

#### Scenario: ERP unavailable

- **WHEN** the record shows data of 2026-11-30T17:00:00Z and the seller activates Atualizar and the API answers 503 with `lastUpdatedAt` 2026-12-01T13:00:00Z
- **THEN** the record stays on screen with its previous credit and "Dados de 30/11/2026 às 14:00"
- **AND** "Não foi possível atualizar agora. Mostrando dados de 30/11/2026 às 14:00" is announced as a status
- **AND** no time other than the one of the data on screen is shown

#### Scenario: ERP unavailable without a valid time

- **WHEN** the seller activates Atualizar and the API answers 503 without a valid `lastUpdatedAt`, while the record shows data of 2026-11-30T17:00:00Z
- **THEN** the record stays on screen with "Não foi possível atualizar agora. Mostrando dados de 30/11/2026 às 14:00"

#### Scenario: Other failure

- **WHEN** the seller activates Atualizar and the request fails with a server error and no `lastUpdatedAt`, while the record shows data of 2026-11-30T17:00:00Z
- **THEN** the record stays on screen with "Não foi possível atualizar agora. Mostrando dados de 30/11/2026 às 14:00"

#### Scenario: Customer no longer accessible

- **WHEN** the seller activates Atualizar and the API answers 403
- **THEN** the record is replaced by "Você não tem acesso a este cliente"

#### Scenario: Customer no longer exists

- **WHEN** the seller activates Atualizar and the API answers 404
- **THEN** the record is replaced by "Cliente não encontrado"

#### Scenario: Session expired during the refresh

- **WHEN** the seller activates Atualizar and the API answers 401
- **THEN** the portal shows sign-in, without the refresh failure message

### Requirement: The refreshable record fits every width

At 390 px, 768 px, and 1280 px the record with the Atualizar button and the data
time SHALL fit without horizontal scrolling, keep its text uncut, and keep touch
targets of at least 44 px, with no accessibility violation.

#### Scenario: Record at each width

- **WHEN** the record is opened at 390 px, 768 px, and 1280 px
- **THEN** the page has no horizontal scroll, the Atualizar button is at least 44 px tall, and an accessibility scan finds no violation
