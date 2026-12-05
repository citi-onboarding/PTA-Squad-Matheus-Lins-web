## Purpose

Lets the commercial manager see every stored supply contract with its notice
deadline and notice state, closest deadline first, so she decides in time
whether to renew (F21, US-021, EP-09, RN-08, RN-11).

## ADDED Requirements

### Requirement: The manager sees every contract with its notice state

`/contratos` SHALL show, for a signed-in manager, every contract the API
returns, in the order the API returns them (closest notice deadline first). Each
contract SHALL show the customer's legal name and code, the contract number, the
end date, the notice deadline, and the state. Calendar dates SHALL be shown as
`dd/mm/aaaa` exactly as the API sends them, without any timezone shift. The
state SHALL be shown as a status label with its text:

- `ON_TIME`: "Em dia";
- `NOTICE_DUE`: "Avisar até" followed by the notice deadline;
- `NOTICE_OVERDUE`: "Prazo de aviso vencido";
- `EXPIRED`: "Vencido".

The portal MUST NOT recalculate the state; it shows the API's.

#### Scenario: Contracts in deadline order

- **WHEN** the manager opens `/contratos` and the API returns CF-2025-011 (Materiais Belo Jardim, end 2026-10-31, deadline 2026-10-01, `EXPIRED`) and CF-2026-002 (Construções Sobral, end 2027-01-14, deadline 2026-12-15, `NOTICE_DUE`)
- **THEN** the page shows CF-2025-011 first with "31/10/2026", "01/10/2026", and "Vencido", then CF-2026-002 with "14/01/2027", "15/12/2026", and "Avisar até 15/12/2026", each with the customer's name and code

#### Scenario: The four states

- **WHEN** the API returns one contract in each state, with the `NOTICE_DUE` deadline on 2026-12-20
- **THEN** the page shows "Em dia", "Avisar até 20/12/2026", "Prazo de aviso vencido", and "Vencido"

#### Scenario: The 6 sample contracts

- **WHEN** the API returns the 6 sample contracts with the states of the answer key
- **THEN** the page shows CF-2025-011 and CF-2025-014 as "Vencido", CF-2025-019 as "Prazo de aviso vencido", CF-2026-002 as "Avisar até 15/12/2026", CF-2026-005 as "Avisar até 30/12/2026", and CF-2025-016 as "Em dia", in that order

#### Scenario: Labelled cards on a phone

- **WHEN** the manager opens `/contratos` on a 390 px wide screen
- **THEN** each contract shows as a card with labelled customer, number, end date, notice deadline, and state, with no horizontal scrolling

#### Scenario: Table on a wide screen

- **WHEN** the manager opens `/contratos` on a screen at least 768 px wide
- **THEN** the contracts show as a table with the column headers "Cliente", "Número", "Término", "Prazo de aviso", and "Situação", with no horizontal scrolling

### Requirement: The manager filters contracts by state and customer

`/contratos` SHALL offer a state filter (all, "Em dia", "Avisar até…", "Prazo de
aviso vencido", "Vencido") and a customer filter (all, or one of the customers
that have a stored contract, by name and code). A chosen filter SHALL ask the
API for the matching contracts only and SHALL be kept in the page address, so
reloading the page keeps it. Both filters SHALL be labelled and usable with the
keyboard.

#### Scenario: Filter by state

- **WHEN** the manager picks the state "Vencido"
- **THEN** the page asks the API for `status=EXPIRED` and shows only the contracts it returns
- **AND** the address keeps the filter after a reload

#### Scenario: Filter by customer

- **WHEN** the manager picks a customer
- **THEN** the page asks the API for that `customerCode` and shows only that customer's contracts

#### Scenario: Filters are native labelled selects

- **WHEN** the manager reaches the "Situação" filter with the keyboard and changes it
- **THEN** the filter is a native select named by its visible label, and the chosen value is applied

#### Scenario: Unknown state in the address

- **WHEN** the manager opens `/contratos?situacao=LATE`
- **THEN** the page treats the state filter as all and asks the API without a `status`

#### Scenario: No contract for the filters

- **WHEN** a filter is chosen and the API returns no contract
- **THEN** the page shows "Nenhum contrato com esses filtros" and the filters stay available

### Requirement: The contracts page shows its loading, empty, error, and denied states

While the contracts load, the page SHALL say so. With no stored contract and no
filter, it SHALL show "Nenhum contrato salvo". When the request fails or the
answer is invalid, it SHALL show "Não foi possível carregar os contratos." and a
"Tentar de novo" button that repeats the request. A 401 SHALL end the session
as on every page. A signed-in role other than manager SHALL see "Você não tem
acesso a esta página" and the page MUST NOT ask the API for contracts; an API
403 SHALL show the same message.

#### Scenario: Loading

- **WHEN** the manager opens `/contratos` and the API has not answered yet
- **THEN** the page shows "Carregando contratos…"

#### Scenario: No contract saved

- **WHEN** the API returns no contract and no filter is chosen
- **THEN** the page shows "Nenhum contrato salvo"

#### Scenario: Invalid answer

- **WHEN** the API answers 200 with a body that does not match the contracts contract
- **THEN** the page shows "Não foi possível carregar os contratos." and "Tentar de novo"

#### Scenario: Request fails and is retried

- **WHEN** the contracts request fails
- **THEN** the page shows "Não foi possível carregar os contratos." and "Tentar de novo"
- **AND** pressing "Tentar de novo" repeats the request and shows the contracts when it succeeds

#### Scenario: Seller opens the contracts

- **WHEN** a signed-in seller opens `/contratos`
- **THEN** the page shows "Você não tem acesso a esta página" and no contracts request is made

#### Scenario: API refuses access

- **WHEN** the manager opens `/contratos` and the API answers 403
- **THEN** the page shows "Você não tem acesso a esta página"
