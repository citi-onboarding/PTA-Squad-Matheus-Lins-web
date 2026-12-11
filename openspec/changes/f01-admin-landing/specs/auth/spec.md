F01, US-001, PRD §4.2, RN-08. This delta updates the requirements from [f01-login](../../../f01-login/specs/auth/spec.md).

## MODIFIED Requirements

### Requirement: Valid sign-in leads to the role's home page

The portal SHALL offer a sign-in page at `/entrar` with labelled email and password fields and an "Entrar" button. On valid credentials it MUST open the home page of the user's role: seller → `/clientes`, manager → `/painel`, finance → `/painel`, admin → `/admin/usuarios`.

#### Scenario: Seller signs in

- **WHEN** a seller submits the correct email and password on `/entrar`
- **THEN** the portal shows `/clientes`

#### Scenario: Manager signs in

- **WHEN** a manager submits the correct email and password on `/entrar`
- **THEN** the portal shows `/painel`

#### Scenario: Finance signs in

- **WHEN** a finance user submits the correct email and password on `/entrar`
- **THEN** the portal shows `/painel`

#### Scenario: Admin signs in

- **WHEN** an admin submits the correct email and password on `/entrar`
- **THEN** the portal shows `/admin/usuarios`

### Requirement: Users can sign out

The portal SHALL offer a "Sair" button on internal pages. Activating it MUST call the API sign-out, discard the token, and show `/entrar`. Going back in the browser afterwards MUST NOT show an internal page. The page where the user signed out MUST NOT be kept as a return page: the next sign-in leads to the home page of the role that signs in.

#### Scenario: Sign out

- **WHEN** a signed-in user activates "Sair"
- **THEN** the API sign-out is called with the session token
- **AND** the stored token is discarded
- **AND** the portal shows `/entrar`

#### Scenario: Back after sign-out

- **WHEN** a user signs out and then goes back in the browser
- **THEN** the portal shows `/entrar` instead of the internal page

#### Scenario: Next sign-in after sign-out

- **WHEN** a seller signs out from `/clientes` and an admin then signs in on the same browser
- **THEN** the portal shows `/admin/usuarios`

## ADDED Requirements

### Requirement: The legacy administrator entry opens user administration

For an authenticated ADMIN, the portal MUST resolve `/admin` to `/admin/usuarios` and replace the legacy entry in browser history. The existing session and role restrictions MUST apply before the redirect.

#### Scenario: Administrator opens the legacy entry

- **WHEN** a signed-in administrator opens `/admin`
- **THEN** the portal settles on `/admin/usuarios` and shows the existing "Usuários" page
- **AND** back navigation returns to the previous history entry when one exists

#### Scenario: Administrator opens the portal root

- **WHEN** a signed-in administrator opens `/`
- **THEN** the portal shows `/admin/usuarios`

#### Scenario: Another role opens the legacy entry

- **WHEN** a signed-in MANAGER, SELLER, or FINANCE user opens `/admin`
- **THEN** the URL stays at `/admin` and the portal shows "Você não tem acesso a esta página"

#### Scenario: Visitor opens the legacy entry

- **WHEN** a visitor without a session opens `/admin`
- **THEN** the portal shows `/entrar` and remembers `/admin`
- **AND** after valid administrator sign-in the portal opens `/admin/usuarios`

### Requirement: The administrator menu offers the three active administrative pages

The administrative menu MUST list "Carga do histórico", "Usuários", and "Sincronização com o ERP". Each link MUST open its existing page.

#### Scenario: Administrator uses the menu

- **WHEN** an administrator uses the administrative menu
- **THEN** the menu lists exactly the three administrative links and following them opens `/admin/carga`, `/admin/usuarios`, and `/admin/sincronizacao` respectively
