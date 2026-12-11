---
title: Carga do histórico shows the original row of each issue (F12)
date: 2026-12-09
owners: [thiagoac07]
tags: [F12, US-012, RN-16, history-load]
related_specs:
  - openspec/changes/f12-history-load-raw-row/specs/history-load-report/spec.md
related_adrs: [ADR-0001]
---

# Carga do histórico shows the original row of each issue (F12)

Task #33 of the Sprint 3 release guide (F12, US-012, Should), due 2026-12-11.
Paired with the backend task `f12-history-load-raw-row`.

## Objective

US-012: opening an issue shows the original row and the reason. The backend now
returns `rawRow`; the issue dialog of `/admin/carga` shows it.

## Scope

### Included

- The issue type gains `rawRow` (string or null), validated with Zod.
- The issue dialog shows "Linha original" with `rawRow` when it exists; without
  it, "Valor original" with `originalValue`, as in #32.

### Out of scope / Non-goals

- Resolving an issue; changing filters, pages or the report blocks.
- Any change to the matching rules.

## Rules and contract

| Item       | Definition                                                                    |
| ---------- | ----------------------------------------------------------------------------- |
| Fields     | `issues.items[].rawRow`: string or null (backend `f12-history-load-raw-row`). |
| Uniqueness | Not applicable.                                                               |
| Listing    | Unchanged.                                                                    |
| Update     | Not applicable.                                                               |
| Deletion   | Not applicable.                                                               |
| Errors     | Unchanged from #32.                                                           |

## Acceptance criteria

- [ ] Given an issue with `rawRow`, when the administrator opens it, then the
      dialog shows "Linha original" with the whole row and the reason.
- [ ] Given an issue without `rawRow`, when the administrator opens it, then the
      dialog shows "Valor original" as before, without error.
- [ ] At 390 px with the keyboard only, the long row wraps without horizontal
      scrolling.

## Technical constraints

- Only the `history-load` feature; no new dependency.

## Context and references

- PRD: US-012, RN-16. #32 web change `f12-history-load-report`.

## Pending decisions

None.
