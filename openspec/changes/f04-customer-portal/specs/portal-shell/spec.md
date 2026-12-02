## Purpose

Gives every internal page of the portal the same structure: when the ERP data was last synchronized, a warning when the ERP is down, a menu with only the pages of the user's role, and sign-out (US-002, US-004, RN-08).

## ADDED Requirements

### Requirement: The header shows the last successful synchronization

Every internal page MUST show in the header "Sincronizado com o ERP em [data e hora]" with the oldest last successful synchronization among customers, products, and receivables, in Brazilian date and time. When some entity was never synchronized, it MUST show "Ainda não sincronizado com o ERP". When the status cannot be read, it MUST show "Sincronização indisponível" without blocking the page.

#### Scenario: Oldest successful sync

- **WHEN** customers synced at 2026-11-30 15:00, products at 14:00, and receivables at 15:30 (America/Recife) and any internal page loads
- **THEN** the header shows "Sincronizado com o ERP em 30/11/2026 às 14:00"

#### Scenario: Never synchronized

- **WHEN** any entity has no successful sync and an internal page loads
- **THEN** the header shows "Ainda não sincronizado com o ERP"

#### Scenario: Status unavailable

- **WHEN** the sync status request fails and an internal page loads
- **THEN** the header shows "Sincronização indisponível" and the page content still loads

### Requirement: An ERP outage is announced on every screen

When the latest synchronization attempt of any entity failed, every internal page MUST show an alert indicator in the header and the banner "O ERP está fora do ar. Você está vendo os dados de [data e hora]" with the same time as the header; when there is no successful synchronization yet, the banner MUST read "O ERP está fora do ar. Ainda não há dados sincronizados do ERP."

#### Scenario: ERP down

- **WHEN** the last customers attempt failed and the oldest successful sync was 30/11/2026 at 14:00, and any internal page loads
- **THEN** the banner shows "O ERP está fora do ar. Você está vendo os dados de 30/11/2026 às 14:00"
- **AND** the header shows an alert indicator

#### Scenario: ERP down before any synchronization

- **WHEN** the last customers attempt failed and some entity was never synchronized, and any internal page loads
- **THEN** the banner shows "O ERP está fora do ar. Ainda não há dados sincronizados do ERP." and the header shows the alert indicator

#### Scenario: ERP up

- **WHEN** every latest attempt succeeded
- **THEN** no ERP-down banner is shown

### Requirement: The menu shows only the pages of the user's role

The portal SHALL show a menu with only the pages the user's role may open, and a Sair button that stays visible in the header at every width: seller → Clientes; manager → Painel, Clientes, Contratos; finance → Painel, Clientes; admin → Administração. Below 1024 px wide (phones and tablets) the menu MUST be a drop-down list opened by a labelled button and usable with the keyboard, so the page content uses the full width; from 1024 px it MUST be a side menu; while open, Escape MUST close it and return the focus to the menu button, and a click outside the menu MUST close it.

#### Scenario: Seller menu

- **WHEN** a seller opens any internal page
- **THEN** the menu offers Clientes only and the header offers Sair

#### Scenario: Manager menu

- **WHEN** a manager opens any internal page
- **THEN** the menu offers Painel, Clientes, and Contratos and the header offers Sair

#### Scenario: Finance menu

- **WHEN** a finance user opens any internal page
- **THEN** the menu offers Painel and Clientes and the header offers Sair

#### Scenario: Admin menu

- **WHEN** an admin opens any internal page
- **THEN** the menu offers Administração and the header offers Sair

#### Scenario: Tablet width

- **WHEN** a user opens an internal page at 768 px wide
- **THEN** the menu is the drop-down behind the "Menu" button and the page content starts at the left margin of the screen
- **AND** at 1024 px the side menu is shown and the "Menu" button is not

#### Scenario: Drop-down at 390 px

- **WHEN** a user at 390 px wide activates the menu button with the keyboard
- **THEN** the menu items become visible and reachable with Tab

#### Scenario: Escape closes the drop-down

- **WHEN** the drop-down is open and the user presses Escape
- **THEN** the menu closes and the focus returns to the menu button

#### Scenario: A click outside closes the drop-down

- **WHEN** the drop-down is open and the user clicks outside the menu
- **THEN** the menu closes

### Requirement: The portal structure fills the screen

On every screen width, the header and the side menu MUST reach the edges of the screen: the side menu MUST start at the left edge and run the full height below the header, and the header background and its content MUST span the full width with the page margins of DESIGN.md. The page content MUST stay fluid with a reading-friendly maximum width in the area beside the menu.

#### Scenario: Wide monitor

- **WHEN** a user opens an internal page at 1920 px and at 2560 px wide
- **THEN** the side menu starts at the left edge of the screen and reaches the bottom of the viewport, and the brand in the header is within 32 px of the left edge

### Requirement: Portal pages follow the design system with a readable width

The sign-in page and every internal page, including the provisional pages and the access-denied page, MUST use the portal's design system (DESIGN.md: dark canvas, labelled fields, primary button, error banner) and MUST keep their content at a readable width: at 390 px they fill the screen minus its side margins without horizontal scroll, and on a desktop screen the sign-in form is at least 320 px wide and the text of a provisional or access-denied page is not wrapped word by word. The sign-in behavior of F01 (labels, messages, and redirects) MUST stay the same.

#### Scenario: Sign-in form width

- **WHEN** a visitor opens `/entrar` on a desktop screen and at 390 px
- **THEN** the sign-in form is at least 320 px wide on the desktop, fills the 390 px screen minus its margins, and has no horizontal scroll and no automatically detectable accessibility violation

#### Scenario: Provisional and access-denied pages width

- **WHEN** a seller opens the provisional Novo pedido page and the Painel page they cannot access on a desktop screen
- **THEN** each page title is on a single line
