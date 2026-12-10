## ADDED Requirements

### Requirement: Notice banner for the manager

Every internal page SHALL show the manager a banner with the number of contracts
in the notice queue:

- "1 contrato precisa de aviso" for one contract;
- "N contratos precisam de aviso" for more.

The banner SHALL link to `/contratos/avisos`. There SHALL be no banner:

- when the queue is empty;
- while the queue is loading;
- when the queue cannot be read;
- for any role other than the manager. In that case the portal SHALL NOT
  request the queue.

#### Scenario: One notice to send

- **WHEN** the manager opens any internal page and the queue holds one contract
- **THEN** she sees the banner "1 contrato precisa de aviso" with a link to the notices page

#### Scenario: Several notices

- **WHEN** the queue holds three contracts
- **THEN** the banner says "3 contratos precisam de aviso"

#### Scenario: Empty queue

- **WHEN** the queue is empty
- **THEN** no banner is shown

#### Scenario: Other roles

- **WHEN** a seller opens an internal page
- **THEN** no banner is shown and the queue is not requested

#### Scenario: Queue cannot be read

- **WHEN** the queue request fails with a server error
- **THEN** no banner is shown

### Requirement: Notices page

`/contratos/avisos` SHALL list each notice in the order the API returns, the
closest notice deadline first, with:

- the customer name;
- the contract number;
- the notice deadline as `dd/mm/aaaa`;
- the state: "Avisar até dd/mm/aaaa" for a due notice, "Prazo de aviso
  vencido" for an overdue one, with the same tones as `/contratos`.

The page SHALL show:

- a loading state;
- an empty state "Nenhum contrato precisa de aviso agora.";
- an error state with a retry action.

Only the manager SHALL reach the page. Other roles SHALL see "Você não tem
acesso a esta página", and so SHALL the manager when the API refuses the queue
with 403. At 390 px the page SHALL have no horizontal scrolling,
and it SHALL work with the keyboard only.

#### Scenario: Notice due in 20 days

- **WHEN** the queue holds a contract with status `NOTICE_DUE` and notice deadline 2026-12-29
- **THEN** the page shows its customer, number, "29/12/2026" and "Avisar até 29/12/2026"

#### Scenario: Overdue notice

- **WHEN** the queue holds a contract with status `NOTICE_OVERDUE`
- **THEN** its state reads "Prazo de aviso vencido"

#### Scenario: No notices

- **WHEN** the queue is empty
- **THEN** the page shows "Nenhum contrato precisa de aviso agora."

#### Scenario: Queue cannot be read

- **WHEN** the queue request fails with a server error
- **THEN** the page shows an error message and a "Tentar novamente" action

#### Scenario: Seller opens the page

- **WHEN** a seller opens `/contratos/avisos`
- **THEN** the page shows "Você não tem acesso a esta página"

#### Scenario: The API refuses the queue

- **WHEN** the queue request answers 403
- **THEN** the page shows "Você não tem acesso a esta página" and no retry action

#### Scenario: Closest deadline first

- **WHEN** the API returns an overdue notice before a due notice
- **THEN** the page lists them in that order

#### Scenario: Medium and wide screens

- **WHEN** the manager opens the page at 768 px
- **THEN** the notices are labelled cards, with no horizontal scrolling
- **AND** at 1280 px they are a table where the number, the state and the action each stay on one line

#### Scenario: Narrow screen and keyboard

- **WHEN** the manager uses the banner and the page at 390 px with the keyboard only
- **THEN** she reaches every notice and its action without horizontal scrolling

### Requirement: Marking a notice as handled

Each notice SHALL offer "Marcar como tratado". It opens a confirmation with an
optional note field limited to 500 characters; a longer note SHALL be blocked
before sending. On confirming, the portal SHALL send the handling with the
note.

- **201:** the notice SHALL leave the queue and the banner count, and the page
  SHALL confirm "Aviso do contrato N tratado por NOME em dd/mm/aaaa".
- **409:** the page SHALL say "Este aviso já foi tratado ou saiu da fila." and
  reload the queue.
- **Other failures:** the dialog SHALL say "Não foi possível marcar o aviso.
  Tente novamente." and the notice SHALL stay in the queue.

#### Scenario: Handle a notice

- **WHEN** the manager marks contract CF-2025-014 as handled and the API answers 201 with handledBy Fernanda Cavalcanti
- **THEN** the contract leaves the list and the banner count drops by one
- **AND** the page shows "Aviso do contrato CF-2025-014 tratado por Fernanda Cavalcanti em 09/12/2026"

#### Scenario: Handle with a note

- **WHEN** the manager writes "Liguei para o cliente" and confirms
- **THEN** the request carries that note

#### Scenario: Already handled

- **WHEN** the API answers 409
- **THEN** the page shows "Este aviso já foi tratado ou saiu da fila." and reloads the queue

#### Scenario: Note too long

- **WHEN** the note has more than 500 characters
- **THEN** the confirmation cannot be sent and the field explains the limit

#### Scenario: Handling fails

- **WHEN** the API answers a server error to a handling
- **THEN** the dialog says "Não foi possível marcar o aviso. Tente novamente."
- **AND** after closing it the notice is still listed
