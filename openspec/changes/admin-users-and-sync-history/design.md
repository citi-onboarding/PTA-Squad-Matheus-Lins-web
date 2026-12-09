## Context

See [proposal.md](proposal.md) and the two Web deltas. PRD §4.2 places account and sync administration with ADMIN. The locally available offline prototype defines the screens and uses mobile record cards. The repository's approved [Midnight Radiance 2 design system](../../../DESIGN.md) defines the current styling and directs screens to use the existing primitives during the shared-token transition.

The backend source of truth is commit `710c3bb` of [PR #24](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-Backend/pull/24), including its OpenAPI, admin-user and ERP sync history schemas, tests, OpenSpec change, and ADRs 0005 and 0015.

## Goals / Non-Goals

**Goals** are to compose two protected routes with the current portal shell, keep writes compatible with the backend's account and session contracts, and render one server page of history at a time.

**Non-goals** are a new transport, session policy, navigation shell, seller directory, shared token rollout, or redesign.

## Decisions

### D1. Compose authorization and features in the app

Use `ProtectedLayout` and `RequireRole page="admin"` for both routes, and `canAccess(role, "admin")` for the administrative menu entries. Keep the existing `/admin` landing route. The app passes the current account ID and session context to feature pages. A separate role matrix or a feature-to-feature import would duplicate established ownership. Reuse the existing role schema by moving its definition to shared auth code when both contracts need it.

PRD §4.2 defines ADMIN, MANAGER, SELLER, and FINANCE. The backend's create, update, and public response schemas use that same four-value enum. Task #28 explicitly lists ADMIN, MANAGER, and SELLER as the roles assignable in the Web form. The technical SDD review confirmed that existing FINANCE accounts remain listed and editable. Preserve their current role in an edit and omit the unchanged `role` from any PATCH. The Web form scope does not change the backend contract.

### D2. Match the existing account contract inside the prototype's modal

Reuse the shared modal, labelled input and select, buttons, alert, toast, loading indicator, and responsive `DataTable`. Keep the prototype's account columns supported by the API and add the task's edit action. The prototype's sample "Último acesso" has no corresponding field. The sample modal shows a seller name list and invitation link. The real API requires an initial password and has no ADMIN-accessible seller catalogue. `GET /customers` is restricted to SELLER, MANAGER, and FINANCE. The technical SDD review confirmed a labelled text input for the ERP code, shown for SELLER. The backend matches it exactly against today's stored customer data and reports a nonexistent code on submit. A hardcoded, account-derived, or customer-derived dropdown cannot enumerate valid ERP codes within scope.

### D3. Use validated HTTP and the established session expiry flow

Inject the shared Fetch-based `ApiClient` and use relative paths. Keep Zod contracts at each feature boundary. Keep account and history reads in TanStack Query using the existing per-session key pattern. Include the page number in the history key and invalidate the account list after successful writes. Keep password values in the form and in the in-flight call, outside mutation-cache variables and error reporting. The write orchestration can use local pending and feedback state and invoke the injected API directly. Map HTTP status and recognized validation errors to fixed Portuguese messages. Use a safe fallback for other responses and never display a raw Problem Details body.

On self-edit, let app composition recheck the same active session through `GET /auth/me` after the successful write. A name update refreshes the displayed profile. Successful self password replacement invalidates the current token server-side and the recheck produces 401. The existing token-aware 401 callback and protected layout handle expiry. The app starts the recheck only while the originating session is still current. Changes to another account follow backend revocation and leave the acting admin's session alone. A second expiry mechanism or a frontend timer would duplicate the backend policy.

### D4. Display the backend's history projection and page metadata

Start with page 1 and send only `page`. Use `page`, `pageSize`, and `totalItems` for previous and next controls using existing buttons. Keep API ordering and format absolute timestamps with `parseAbsolute` and the shared Recife formatters. Use labelled cards at narrow widths and the semantic table where the full column set fits. Reuse the result badge and translate known safe history errors, falling back to a generic Portuguese failure summary. The prototype's sample incremental/on-demand labels and changed-item counts cannot be derived from this projection. Apply the ERP-only contract, which excludes historical load records and provides no filters or triggers.

### D5. Email change, finance, and deactivation (PM, 2026-12-08)

The published test accounts must become the real people's accounts before the 2026-12-10 homologation. The form therefore edits the email (sent trimmed and lowercased, and only when it differs from the stored one under the same normalization, so a legacy mixed-case email is not resent) and offers FINANCE like the other roles. The list shows the API's order (active first), a "Situação" filter sent as `status` and kept in the query key, the shared `StatusBadge` with "Desativada", and "Desativar" or "Reativar" beside "Editar". Deactivation ends the person's sessions at once, so "Desativar" first opens the shared modal naming the account and the effect; only "Desativar conta" sends the request, and "Fechar" or Escape cancels it and returns focus to the trigger (PM, 2026-12-08, after the review). Reactivation stays a direct action. Both confirm the result with a toast. The page refuses the administrator's own deactivation before any request; the API refuses it too (HTTP 422). The email field warns that a new email ends the account's open sessions.

## Risks / Trade-offs

- ERP codes are entered manually. An explicit label and the API's exact validation provide feedback without expanding access or adding a data source.
- Date and error values are nullable. Keep running, no timestamp, and no error legible without filling missing data with fixtures.
- Offset pagination can shift when runs arrive between requests. Preserve the order and metadata of each individual response.
- The technical SDD approval adopts the current ERP-only contract per Task #28. The backend change summary records that formal PM alignment remained pending.

## Migration Plan

Run the Web against the unmodified backend commit with an isolated disposable PostgreSQL cluster or container, independent ports, and synthetic users, customers and sync runs. Exercise the browser without HTTP interception for acceptance evidence. Deploy the backend contract before enabling the Web release. The Web needs no independent database migration, new dependency, or new public environment value. Reverting the Web change removes its new pages and links. Previously revoked sessions follow the backend policy.
