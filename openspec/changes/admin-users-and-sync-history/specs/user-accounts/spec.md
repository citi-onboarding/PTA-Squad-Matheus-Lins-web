## Purpose

Lets DistriLux administrators provision and maintain Web portal accounts while preserving role boundaries and the ERP seller portfolio (F01, US-001, PRD §4.2, RN-08, RN-14).

## ADDED Requirements

### Requirement: User administration requires an administrator session

The portal SHALL offer "Usuários" at `/admin/usuarios` exclusively to ADMIN, including on direct navigation. It MUST preserve the sign-in flow for visitors without a valid session.

#### Scenario: Administrator opens the user page

- **WHEN** an administrator follows "Usuários" from the menu or opens the URL directly
- **THEN** the user page opens

#### Scenario: Another role opens the user page (CA05)

- **WHEN** a signed-in MANAGER, SELLER, or FINANCE user opens `/admin/usuarios` directly
- **THEN** the page shows exactly "Você não tem acesso a esta página" as the denial heading
- **AND** the menu omits the link and the portal sends no account-list request

#### Scenario: The session is missing or invalid

- **WHEN** a visitor without a session opens the page or the API rejects its current session with 401
- **THEN** the existing sign-in flow takes over

### Requirement: Administrators can read the public account list

The user page SHALL show the accounts from `GET /users` in the API's name and ID order, with name, email, role, ERP seller code where present, and an edit action.

#### Scenario: The API returns existing accounts

- **WHEN** the account list arrives, including an existing FINANCE account
- **THEN** the page presents every returned account in order with the public fields and an edit action

#### Scenario: The list is loading, empty, or unavailable

- **WHEN** the list is pending, returns no items, or fails
- **THEN** the page distinguishes loading, empty, and error states
- **AND** a failed list can be requested again without leaving the page

### Requirement: Administrators can provision accounts

The portal SHALL collect name, email, initial password, and one of ADMIN, MANAGER, or SELLER. It MUST require a valid email, a nonblank name and a password of at least eight characters. The ERP seller code is required only for SELLER. The backend determines whether a code exists and whether an email is unique.

#### Scenario: An administrator provisions a seller (CA01)

- **WHEN** an administrator submits a valid name, unique email, initial password and existing ERP seller code as SELLER
- **THEN** the portal creates that account through `POST /users`, confirms success, and refreshes the list
- **AND** the new seller can sign in through the existing flow and see only their assigned portfolio

#### Scenario: An administrator provisions a non-seller

- **WHEN** an administrator provisions an ADMIN or MANAGER account after entering a code with SELLER selected
- **THEN** the portal sends no non-null seller code for the selected role

#### Scenario: The form has invalid or missing fields

- **WHEN** the name is blank, email is invalid, password is too short, or the seller code is blank for SELLER
- **THEN** the form identifies the invalid fields in Portuguese without submitting the account

#### Scenario: The email is already in use (CA02)

- **WHEN** account creation returns 409
- **THEN** the form states in Portuguese that the email is already registered

#### Scenario: The seller code does not exist (CA03)

- **WHEN** the API returns 422 for a submitted seller code
- **THEN** the form states in Portuguese that the code was not found in the synchronized customer records

### Requirement: Administrators can edit permitted account fields

The portal SHALL offer edits to name, role, seller code and an optional replacement password. It MUST display the email read-only, leave the replacement password empty on opening, and send only changed permitted fields to `PATCH /users/{id}`. The current role of a legacy FINANCE account can be retained. Allowed role assignments are ADMIN, MANAGER, and SELLER. The portal MUST prevent an administrator from removing their own ADMIN role.

#### Scenario: An administrator saves a permitted partial edit

- **WHEN** an administrator changes a name, role, or portfolio and saves
- **THEN** the portal sends only the permitted changes, confirms success and refreshes the list
- **AND** a name-only change preserves the affected session

#### Scenario: An administrator updates an existing FINANCE account without changing its role

- **WHEN** the administrator saves a new name for an account currently assigned to FINANCE
- **THEN** the request contains the new name without the unchanged role
- **AND** the updated account still appears with the Financeiro role

#### Scenario: An administrator opens an account and submits no changes

- **WHEN** the editor opens and the administrator leaves all fields unchanged
- **THEN** the email cannot be edited, the password field is empty, and no PATCH is sent

#### Scenario: The account becomes or ceases to be a seller

- **WHEN** the administrator assigns SELLER to a non-seller or changes an existing SELLER to another allowed role
- **THEN** assigning SELLER requires a nonblank code
- **AND** removing SELLER sends no non-null code and the refreshed list shows no seller association

#### Scenario: An administrator edits their own account

- **WHEN** the administrator opens their own editor
- **THEN** they cannot select another role

#### Scenario: An administrator replaces another account's password

- **WHEN** the administrator saves a valid replacement password for another user
- **THEN** the change succeeds and the administrator remains signed in
- **AND** the affected user's previous session is refused by the API on the next protected request

#### Scenario: An administrator changes another account's effective role or portfolio

- **WHEN** the administrator saves an effective role or seller code change for another user
- **THEN** the administrator remains signed in
- **AND** the affected user's previous session is refused by the API and sign-in restores access with the updated permissions

#### Scenario: An administrator replaces their own password

- **WHEN** the administrator successfully saves their own replacement password
- **THEN** the portal checks the current session and follows the existing sign-in flow when it receives 401

### Requirement: Account writes protect credentials and report failures safely

The portal MUST keep passwords out of application caches, storage, feedback and logs. It MUST give safe Portuguese feedback for 400, 403, 404, 409, 422, and unexpected failures, and use the existing session handling for 401.

#### Scenario: A write is pending

- **WHEN** the administrator has submitted a write and its response is pending
- **THEN** repeated submission cannot send another write

#### Scenario: A write is rejected

- **WHEN** a write returns invalid input, forbidden operation, missing user, conflicting email, unknown seller code, or an unexpected failure
- **THEN** the portal announces the corresponding safe Portuguese feedback without exposing the backend's raw problem text
- **AND** the portal never displays a success confirmation for the rejected write

#### Scenario: The password form is submitted or closed

- **WHEN** an administrator submits or closes the password form
- **THEN** the password is absent from application caches, browser storage and logs

### Requirement: Account administration is keyboard-accessible on desktop and mobile

The account list and forms SHALL expose labelled controls and the same fields and actions at 390 px and desktop widths.

#### Scenario: An administrator uses the form at 390 px

- **WHEN** the administrator opens and closes the form by keyboard
- **THEN** the portal returns focus to the trigger and the page has no horizontal overflow
- **AND** automated accessibility checks report no violations covered by the repository's axe rules
