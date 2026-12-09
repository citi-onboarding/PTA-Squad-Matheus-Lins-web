## MODIFIED Requirements

### Requirement: Choosing another week

The manager SHALL be able to go to the previous week, to the next week up to
the current week, and to the week of any chosen date up to today. Every number
of the revenue (total, comparison, sellers, states) SHALL then be that week's,
and the chosen week SHALL be kept in the page address, so a reload or an error
keeps it. A week after the current one given in the address SHALL be ignored
and the current week shown. While a week loads or fails, the week controls
SHALL stay on the page with the focus where it was.

The chosen date SHALL be shown and typed as dd/mm/yyyy whatever the browser's
language, with the slashes put in as the digits are typed. A week SHALL be
asked for only once the date is complete. A complete date that does not exist
SHALL show "Data inválida." and a complete date after today in Recife SHALL
show "Escolha uma data até hoje."; in both cases the week on screen SHALL stay.

#### Scenario: Previous week

- **WHEN** the manager goes to the previous week
- **THEN** the dates, the total, the comparison, and the seller and state tables are that week's

#### Scenario: A chosen date

- **WHEN** the manager types 02122026 in "Escolher semana"
- **THEN** the field reads 02/12/2026 and the dashboard shows the week of 30/11/2026 to 06/12/2026

#### Scenario: A date still being typed

- **WHEN** the manager has typed only part of a date
- **THEN** no week is asked for that partial date, no message is shown, and the field keeps the focus

#### Scenario: A date that does not exist

- **WHEN** the manager types 31/02/2026
- **THEN** "Data inválida." is shown under the field and the week on screen stays

#### Scenario: A date after today

- **WHEN** today is 07/12/2026 in Recife and the manager types 08/12/2026
- **THEN** "Escolha uma data até hoje." is shown under the field and the week on screen stays

#### Scenario: The chosen day in the field

- **WHEN** the manager goes to the previous week, or opens an address with a chosen week
- **THEN** "Escolher semana" shows that day as dd/mm/yyyy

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
