## Purpose

Lets the administrator read, in the portal, what the history load of the legacy
spreadsheets read, loaded, corrected, discarded, and left pending, and open
each issue (F12, US-012).

## ADDED Requirements

### Requirement: Only the administrator opens Carga do histórico

The page `/admin/carga` SHALL be offered in the menu and opened only for the
administrator; any other role SHALL see "Você não tem acesso a esta página", and
an API answer of 403 SHALL show the same message.

#### Scenario: Administrator

- **WHEN** the administrator opens the portal
- **THEN** the menu has "Carga do histórico" and it opens `/admin/carga`

#### Scenario: Another role

- **WHEN** a manager or a seller opens `/admin/carga`
- **THEN** the page shows "Você não tem acesso a esta página" and no report

### Requirement: One block per file with its counts and problems

The page SHALL show one block per file of the report, with its spreadsheet
name, the latest run's date and result, the counts read, loaded, corrected,
discarded, and pending, and the problems by kind: the reason in Portuguese, the
treatment as "Pendente", "Descartada", or "Corrigida", and the count.

#### Scenario: A load that ran

- **WHEN** the report has the three files
- **THEN** each block shows read, loaded, corrected, discarded, and pending and its problems by kind

#### Scenario: No load yet

- **WHEN** the report has no file
- **THEN** the page shows "A carga do histórico ainda não rodou" and the command `pnpm load:history`

### Requirement: The issue list with filters and pages

The page SHALL list the issues in the API order (pending first), with filters
by file, treatment, and reason kept in the page address, 50 per page with
previous and next pages, and SHALL show for each issue its file, row, reason in
Portuguese, and treatment. Choosing a problem in a file block SHALL filter the
list by that file, treatment, and reason.

#### Scenario: Filters

- **WHEN** the administrator chooses the file "titulos.csv" and the treatment "Pendente"
- **THEN** the list asks the API for those filters and shows only those issues, and a reload keeps them

#### Scenario: Pages

- **WHEN** 60 issues match
- **THEN** the list shows 50, says page 1 of 2, and "Próxima" shows the remaining 10

### Requirement: An issue opens with its row and original value

Opening an issue SHALL show its spreadsheet row, file, reason, treatment, the
"Valor original", and the "Valor corrigido" when there is one; a missing value
SHALL read "Não registrado".

#### Scenario: Open a pending issue

- **WHEN** the administrator opens a pending issue of row 14
- **THEN** a dialog shows "Linha 14", the reason in Portuguese, and the original value

### Requirement: The page works on a phone

At 390 px the page SHALL have no horizontal scrolling, and the problem and
issue tables SHALL become cards.

#### Scenario: 390 px

- **WHEN** the administrator opens the page at 390 px
- **THEN** there is no horizontal scrolling and no axe violation
