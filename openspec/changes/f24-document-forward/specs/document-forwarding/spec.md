## ADDED Requirements

### Requirement: The forward block offers the suggested destination

For an OTHER document whose `other.forwarded` is null, the forward block SHALL
show the summary, a choice between "Financeiro" and "Gerente" with the
suggested destination preselected (none when there is no suggestion), the
suggestion's reason when present, an optional note of at most 500 characters,
and an "Encaminhar" button.

#### Scenario: Suggestion preselected

- **WHEN** the block shows a document whose suggestion is FINANCE
- **THEN** the summary is visible and "Financeiro" is selected

#### Scenario: No suggestion

- **WHEN** the document has no suggestion
- **THEN** no destination is selected and "Encaminhar" asks for one before sending

### Requirement: The person forwards the document

Activating "Encaminhar" SHALL send the chosen destination and the note. On
success the block SHALL show "Encaminhado para [Financeiro|Gerente] por
[nome] em [data e hora]" and no form. A 409 SHALL show "Este documento já foi
encaminhado" and refresh the document; the message SHALL stay once the
refreshed document shows who forwarded it (2026-12-10); other failures SHALL show an error and
keep the form.

#### Scenario: Switch to Gerente and forward

- **WHEN** the suggestion is FINANCE and the person selects "Gerente" and forwards with a note
- **THEN** the request carries `to` MANAGER and the note
- **AND** the block shows "Encaminhado para Gerente por" with the name and the date

#### Scenario: Already forwarded

- **WHEN** the document's `other.forwarded` is set
- **THEN** the block shows to whom, by whom and when, without the form

#### Scenario: Conflict

- **WHEN** the forward answers 409
- **THEN** the block shows "Este documento já foi encaminhado"
- **AND** the message stays when the refreshed document arrives with `other.forwarded`, next to "Encaminhado para"

### Requirement: Finance and the manager see the received documents

`/documentos/recebidos` SHALL list the inbox: file name, summary, who
forwarded, when, and the note. With no item it SHALL show "Nenhum documento
recebido"; a failure SHALL show an error with retry. The menu item
"Documentos recebidos" SHALL appear only for FINANCE and MANAGER; other roles
opening the route SHALL see "Você não tem acesso a esta página".

#### Scenario: Items listed

- **WHEN** the manager opens the page and the inbox has one item with a note
- **THEN** the page shows its file name, summary, forwarder, date and note

#### Scenario: Empty inbox

- **WHEN** finance opens the page and the inbox is empty
- **THEN** the page shows "Nenhum documento recebido"

#### Scenario: Other roles

- **WHEN** a SELLER or ADMIN user is signed in
- **THEN** the menu has no "Documentos recebidos" item
- **AND** opening the route shows "Você não tem acesso a esta página"

### Requirement: The block and the page work at 390 px with the keyboard

At 390 px, the forward block and the page SHALL be usable with the keyboard
only, without horizontal scrolling and without axe violations.

#### Scenario: Keyboard at 390 px

- **WHEN** the viewport is 390 px wide and the person uses only the keyboard
- **THEN** they can choose a destination, write a note and forward, and read the inbox
- **AND** the page has no horizontal scroll and no axe violations
