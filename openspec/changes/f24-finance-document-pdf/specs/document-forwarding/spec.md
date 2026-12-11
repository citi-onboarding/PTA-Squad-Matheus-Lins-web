## ADDED Requirements

### Requirement: Documentos recebidos opens the PDF of each item

Each item of Documentos recebidos SHALL offer "Abrir PDF", which shows the
document's PDF with the triage viewer under the item; the same button, then
"Fechar PDF", SHALL hide it. The page SHALL keep working at 390 px by keyboard,
without horizontal page scroll and without axe violations. The seller SHALL
keep no access to Documentos recebidos.

#### Scenario: Finance opens a forwarded PDF

- **WHEN** finance chooses "Abrir PDF" on an item of Documentos recebidos
- **THEN** the PDF of that document is requested and shown, and the button reads "Fechar PDF"

#### Scenario: Keyboard at 390 px

- **WHEN** finance opens the PDF at 390 px using only the keyboard
- **THEN** the PDF is shown without horizontal page scroll and the page has no axe violations

#### Scenario: Seller keeps no access

- **WHEN** a seller opens Documentos recebidos
- **THEN** the access-denied page is shown
