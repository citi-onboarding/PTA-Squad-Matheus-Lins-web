## Purpose

Lets DistriLux administrators inspect the timing and outcomes of ERP synchronization attempts from the Web portal (F01, US-001, US-002, PRD §4.2, RN-08, RN-14, RN-15).

## ADDED Requirements

### Requirement: ERP synchronization history requires an administrator session

The portal SHALL offer "Sincronização com o ERP" at `/admin/sincronizacao` exclusively to ADMIN. It MUST preserve the sign-in flow for visitors without a valid session.

#### Scenario: An administrator opens the sync history from the menu

- **WHEN** an administrator follows "Sincronização com o ERP" from the menu
- **THEN** the history page opens

#### Scenario: Another role opens the history page directly (CA05)

- **WHEN** a signed-in MANAGER, SELLER, or FINANCE user opens `/admin/sincronizacao` directly
- **THEN** the page shows exactly "Você não tem acesso a esta página" as the denial heading
- **AND** the menu omits the link and the portal sends no sync-history request

#### Scenario: The session is missing or invalid

- **WHEN** a visitor without a session opens the page or the API rejects its current session with 401
- **THEN** the existing sign-in flow takes over

### Requirement: ERP history displays the API's synchronization attempts

The portal SHALL display only the read-only `ERP_SYNC` history returned by `GET /sync/runs`, in backend order. Each row MUST present type, entity, start and end times in Recife time, result, items read and rejected, and a safe error summary when the API provides one. A missing end time or error SHALL be presented without inventing a value.

#### Scenario: The API returns attempts with different outcomes (CA04)

- **WHEN** the API returns successful, failed, and running attempts
- **THEN** the portal presents each in the same order with all requested fields, Portuguese result labels, and a safe summary for the failure
- **AND** the current ERP status stays available in the common portal header

### Requirement: ERP history uses fixed server pages and supports retry

The portal SHALL start at page 1, request each page on the server on first access, and use the returned page metadata with the fixed size of 50 to determine the boundaries. The page MUST distinguish loading, successful results, empty results, and a failed request.

#### Scenario: More than 50 runs are available

- **WHEN** an administrator opens the first page and advances to the next page
- **THEN** the portal requests page 2 and displays its records from the response
- **AND** navigation cannot advance beyond the last page or go back from the first

#### Scenario: No runs are recorded

- **WHEN** the first page is loading and then returns no runs
- **THEN** loading is replaced by an empty-state message and the next page is unavailable

#### Scenario: A history request fails

- **WHEN** the API returns 403, a server error, or an invalid response for the requested page
- **THEN** the page announces a safe Portuguese error without raw API details
- **AND** the administrator can retry the requested page

### Requirement: History remains readable on desktop and mobile

The full set of history fields and pagination controls SHALL be available with keyboard navigation at 390 px and desktop widths.

#### Scenario: An administrator reads history at 390 px

- **WHEN** an administrator reads the history and navigates its pages with the keyboard
- **THEN** the page has no horizontal overflow and retains all row fields and controls
- **AND** automated accessibility checks report no violations covered by the repository's axe rules
