---
title: Administrator lands on user administration
date: 2026-12-11
owners: [edu74narut, thiagoac07]
tags: [f01, us-001, rn-08, auth, admin, sprint-3]
related_specs: [openspec/changes/f01-admin-landing/specs/auth/spec.md]
related_adrs: []
---

# Administrator lands on user administration

## Objective

The administrator signs in and lands on `/admin`, a provisional page that only
shows "Administração / Em construção". It was created by the task "Tela de
entrada e rotas protegidas no portal" and never replaced; the real
administrator pages are `/admin/usuarios`, `/admin/sincronizacao`, and
`/admin/carga`. The administrator must land directly on a useful page (F01,
US-001, Must, PRD §4.2, Sprint 3, due 2026-12-11).

## Scope

### Included

- `/admin` redirects to `/admin/usuarios` (a router redirect, no page of its
  own).
- The administrator's home page after sign-in becomes `/admin/usuarios`.
- The "Administração" item leaves the administrator's menu; Carga do
  histórico, Usuários, and Sincronização com o ERP remain.
- Remove the administrator's "Em construção" page when no route uses it.

### Out of scope / Non-goals

- A new dashboard or home page for the administrator.
- Changing the Usuários, Sincronização, or Carga do histórico pages.
- Changing the home page of the other roles.
- Any backend change.

## Rules and contract

| Item       | Definition                                                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | Not applicable: no form or data field changes.                                                                                                          |
| Uniqueness | Not applicable.                                                                                                                                         |
| Listing    | The administrator's menu lists Carga do histórico, Usuários, and Sincronização com o ERP, and no "Administração".                                       |
| Update     | Not applicable.                                                                                                                                         |
| Deletion   | The "Em construção" page is deleted when no route uses it.                                                                                              |
| Errors     | A user who is not an administrator and opens `/admin` still sees "Você não tem acesso a esta página" (the same rule as `/admin/*`); a visitor signs in. |

## Acceptance criteria

- [x] Given the administrator, when they sign in with the correct email and
      password, then they land on Usuários (`/admin/usuarios`).
- [x] Given a signed-in administrator, when they open `/admin` in the address
      bar, then they are taken to `/admin/usuarios`.
- [x] Given the administrator's menu, when they look at it, then they see
      Carga do histórico, Usuários, and Sincronização com o ERP, and not
      "Administração".
- [x] Given a manager or a seller, when they open `/admin`, then they see
      "Você não tem acesso a esta página".
- [x] Given the other roles, when they sign in, then they land on the same home
      page as before.

## Technical constraints

- Change `src/app/router.tsx` and the layout menu; v2 components (#31).
- Update the route and sign-in tests that expect `/admin`.
- No backend change.

## Context and references

- 2026-12-10: the PM saw "Administração / Em construção" when signing in as
  Lucas Moura (Administrador TI).
- Administrator pages: "Administração: usuários e sincronização com o ERP" and
  "Relatório da carga do histórico para o administrador" (done).
- OpenSpec change: `openspec/changes/f01-admin-landing/`.
- Dependencies: none open; unblocks none.

## Pending decisions

None.
