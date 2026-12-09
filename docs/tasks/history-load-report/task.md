---
title: "History load report screen for the administrator (F12, #32)"
date: 2026-12-07
owners: [thiagoac07]
tags: [f12, us-012, rn-16, history-load, admin]
related_specs: [openspec/changes/f12-history-load-report/]
related_adrs: [ADR-0003]
---

# History load report screen for the administrator (F12, #32)

## Objective

The backend change `f12-history-load-report` exposes the history load record
(F11) to the administrator. The portal still has no page for it: the
administrator must open "Carga do histórico" and see, per spreadsheet, what was
read, loaded, corrected, discarded, and left pending, by kind of problem, and
open each issue with its row, reason, and original value (US-012).

## Scope

### Included

- The page `/admin/carga` ("Carga do histórico"), for the administrator only,
  with an item in the administrator's menu.
- One block per file: read, loaded, corrected, discarded, pending, the latest
  run's date and result, and the problems by kind (treatment, reason in
  Portuguese, count).
- The list of issues with filters by file, treatment, and reason, 50 per page,
  pending first; opening an issue shows its spreadsheet row, its reason, and
  its original and corrected values.
- "A carga do histórico ainda não rodou" with how to run it, when no load ran.
- 390 px without horizontal scrolling, tables as cards.

### Out of scope / Non-goals

- Running the load, fixing or resolving an issue, exporting.
- The rest of the administration area (#28: users and synchronization).
- Any backend change (backend pull request of the same task).

## Rules and contract

| Item       | Definition                                                                                                                                                |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | As `GET /history-load/report` and `GET /history-load/issues` of the backend change `f12-history-load-report`, validated with Zod.                         |
| Uniqueness | Not applicable.                                                                                                                                           |
| Listing    | Pending first, then discarded, then corrected, by file and row (API order). Filters by file, treatment, and reason kept in the page address; 50 per page. |
| Update     | Not applicable: read-only.                                                                                                                                |
| Deletion   | Not applicable.                                                                                                                                           |
| Errors     | 403 or a non-admin role: "Você não tem acesso a esta página"; a failed request: a message and "Tentar de novo".                                           |

The original value is labelled "Valor original" (the field the load stored,
never the whole line; task owner's decision of 2026-12-07).

## Acceptance criteria

- [ ] Given a load that ran, when the administrator opens Carga do histórico, then the three files show read, loaded, corrected, discarded, and pending.
- [ ] Given a file, when the administrator reads its problems by kind, then each reason appears in Portuguese with its count and treatment (corrigida, descartada, pendente).
- [ ] Given an issue, when the administrator opens it, then the page shows the spreadsheet row, the reason, and the original value.
- [ ] Given a filter by file, treatment, or reason, then the list shows only matching issues, 50 per page, and the filter survives a reload.
- [ ] Given no load ran, when the administrator opens the page, then it shows "A carga do histórico ainda não rodou" and how to run it.
- [ ] Given a manager or a seller, when they open /admin/carga, then they see "Você não tem acesso a esta página".
- [ ] Given 390 px, when the administrator uses the page, then there is no horizontal scrolling and the tables become cards.

## Technical constraints

- Midnight Radiance 2 components and tokens only (ADR 0003, `DESIGN.md`).
- TanStack Query with the injected `ApiClient`; Zod at the feature boundary.
- Playwright + axe for the user-visible page; the API is simulated in e2e.
- Screenshots with fictional data only.

## Context and references

- PRD: US-012 (Should), RN-16; prototype: "Carga do histórico".
- Backend change `f12-history-load-report` (same task, separate pull request).
- #28 (web PR #17) will build the rest of the administration menu.

## Pending decisions

None. The original-value rule was decided on 2026-12-07 (backend task file).
