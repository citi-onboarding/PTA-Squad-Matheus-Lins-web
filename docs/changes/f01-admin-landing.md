---
change_id: f01-admin-landing
date: 2026-12-11
status: in-progress
owners: []
tags: [f01, us-001, sprint-3, web]
related_adrs: [ADR-0003]
openspec_change: openspec/changes/f01-admin-landing/
---

# F01 administrator landing correction

## Objective

Complete the Web administrator landing flow for F01 / US-001 (Must, PRD §4.2, RN-08) by opening user administration from the administrator's sign-in and legacy entry.

## Change made

Set the ADMIN home to `/admin/usuarios`. The router replaces the `/admin` history entry after the existing session and role checks. The obsolete menu entry and placeholder were removed.

## Resulting behavior

- Administrator sign-in, the portal root, and the legacy administrator entry open the existing Users screen.
- Other signed-in roles receive "Você não tem acesso a esta página" at `/admin`. Visitors follow the existing sign-in flow.
- The administrator menu links to Carga do histórico, Usuários, and Sincronização com o ERP. Seller, manager, and finance home routes retain their existing destinations.

## Impact

The change affects only Web navigation. There is no external API, integration, deployment configuration, or data impact.

## Validations executed

| Command              | Output                                                                                                                                                                |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`  | `All matched files use Prettier code style!`                                                                                                                          |
| `pnpm verify`        | Includes `tsc --noEmit`, `eslint .`, Vitest, strict OpenSpec validation, and the skills check. `Tests  1123 passed (1123)`. `Totals: 27 passed, 0 failed (27 items)`. |
| `pnpm build`         | `✓ built in 1.27s`.                                                                                                                                                   |
| `pnpm test:coverage` | `Tests  1123 passed (1123)`. Overall: 95.55% statements, 93.19% branches, 96.93% functions, 96.49% lines. The configured shared-library thresholds passed.            |
| `pnpm test:e2e`      | `2 skipped / 134 passed (4.7m)`. Includes Chromium at 390 px and 1280 px with axe.                                                                                    |

The opt-in disposable Backend checks were skipped.

Review fixes (2026-12-11): the task specification was added at `docs/tasks/admin-landing/task.md`, and three tests that still opened `/admin` as the administrator page (`customer-portal.test.tsx`, `history-load-report.test.tsx`, `order-tracking.test.tsx`) now open `/admin/usuarios`, so only the redirect tests exercise `/admin`. After the fixes: `pnpm verify` exit 0, `Test Files  76 passed (76)`, `Tests  1123 passed (1123)`, `Totals: 27 passed, 0 failed (27 items)`.

Manual check (2026-12-11), Chromium against the running portal and a local API at `develop` with the seed users:

- Lucas Moura (ADMIN) at 390 and 1280 px: sign-in lands on `/admin/usuarios`; opening `/admin` ends on `/admin/usuarios`; no "Em construção"; no "Administração" in the menu; no horizontal scroll; no page error.
- Fernanda Cavalcanti (MANAGER), Patrícia Lins (SELLER), and Sérgio Barros (FINANCE): sign-in lands on `/painel`, `/clientes`, and `/painel` as before; opening `/admin` keeps the URL and shows "Você não tem acesso a esta página".

## Related artifacts

- [Proposal](../../openspec/changes/f01-admin-landing/proposal.md)
- [Auth specification](../../openspec/changes/f01-admin-landing/specs/auth/spec.md)
- [Design](../../openspec/changes/f01-admin-landing/design.md)
- [Task](../tasks/admin-landing/task.md)
- [Tasks and TDD evidence](../../openspec/changes/f01-admin-landing/tasks.md)
- Existing design reference: ADR 0003. New ADR not applicable. The redirect is a small, reversible routing decision within the existing authorization boundary.

## Usage

Sign in as an administrator or open `/admin` while signed in to reach `/admin/usuarios`.

## Implementation notes

Not applicable. The existing dependencies, guards, and v2 screens serve this flow.
