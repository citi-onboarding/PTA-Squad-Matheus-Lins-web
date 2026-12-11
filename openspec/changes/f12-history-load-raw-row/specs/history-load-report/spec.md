## ADDED Requirements

### Requirement: An issue shows its original row when the load kept it

Opening an issue whose `rawRow` is set SHALL show "Linha original" with the
whole row, in place of "Valor original", together with the row number and the
reason. An issue without `rawRow` SHALL keep showing "Valor original" with the
original value, as before. A long row SHALL wrap inside the dialog.

#### Scenario: Pending receivable with its line

- **WHEN** the administrator opens the pending issue whose `rawRow` is "894010;C9999;40480;3/3;100,00;02/01/2025;01/04/2025;;Em aberto"
- **THEN** the dialog shows "Linha original" with that line and the reason "Cliente não está no ERP"

#### Scenario: Issue without a raw row

- **WHEN** the administrator opens an issue whose `rawRow` is null
- **THEN** the dialog shows "Valor original" with its original value and no "Linha original"

#### Scenario: Long row on a phone

- **WHEN** the dialog shows a long original row at 390 px
- **THEN** the row wraps and the page has no horizontal scroll
