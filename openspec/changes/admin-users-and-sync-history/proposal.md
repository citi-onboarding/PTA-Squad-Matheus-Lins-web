## Why

DistriLux administrators need to provision and maintain portal accounts and inspect ERP synchronization attempts from the Web portal. Sprint 3 task #28 extends F01 and US-001 (PRD §4.2) and complements the existing sync status (US-002, RN-15).

## What Changes

- Add "Usuários" at `/admin/usuarios` and "Sincronização com o ERP" at `/admin/sincronizacao` to the administrator's navigation. Protect both direct routes through the existing session and role checks (RN-08).
- List accounts, create accounts with an initial password, and edit supported account fields. Use the ERP seller code to assign a seller portfolio. Prevent self-demotion and follow the API's session revocation behavior.
- Display ERP synchronization history in backend order with server-side pagination, result details, safe error summaries, and loading, empty, and retry states.
- Scope ends at account listing, creation and editing, and read-only ERP history. Self-registration, password recovery, email editing, user deletion, historical load and sync triggers, backend or mobile changes, and redesigns are out of scope.

## Capabilities

### New Capabilities

- `user-accounts`: administrator account listing, provisioning, editing, and seller portfolio assignment (F01, US-001, RN-08).
- `erp-sync-history`: administrator access to paginated ERP run history (F01, US-001, US-002, RN-14, RN-15).

### Modified Capabilities

None. The active `auth` specification still defines the existing sign-in, home routes, and session lifecycle.

## Impact

- Business: administrators provision access and investigate ERP synchronization outcomes from the portal.
- Security: use the current Bearer session and backend access checks. Keep passwords out of logs, browser storage, and application caches (RN-08, RN-14).
- API: consume `GET /users`, `POST /users`, `PATCH /users/{id}`, and `GET /sync/runs` at backend commit `710c3bb`. The Web rollout depends on [Backend PR #24](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-Backend/pull/24) while its contract is absent from backend main.
- Web: extend the existing shell and add two features using the shared UI, HTTP transport, date formatting, and test tooling. No new dependency is planned.
