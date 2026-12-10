## ADDED Requirements

### Requirement: The triage detail of an OTHER document shows the forward block

The triage detail SHALL show the forward block for a document of type OTHER
whose `other` data is present, with its summary and the suggested destination
preselected, and SHALL NOT show it for ORDER or CONTRACT documents. A new
document SHALL start the block afresh. After a forward or a conflict, the
detail SHALL be read again and show to whom, by whom, and when. The detail with
the block SHALL work at 390 px by keyboard without horizontal page scroll and
without axe violations.

#### Scenario: OTHER document

- **WHEN** the seller opens the triage detail of an OTHER document with a suggestion for finance
- **THEN** the forward block shows the summary with Financeiro preselected

#### Scenario: Forward from the detail

- **WHEN** the seller forwards the document from the triage detail
- **THEN** the detail is read again and shows to whom, by whom, and when it was forwarded

#### Scenario: ORDER document

- **WHEN** the seller opens the triage detail of an ORDER document
- **THEN** no forward block is shown

#### Scenario: Keyboard at 390 px

- **WHEN** the seller forwards an OTHER document at 390 px using only the keyboard
- **THEN** the block works without horizontal page scroll and the page has no axe violations
