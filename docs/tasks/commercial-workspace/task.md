---
title: F04 Commercial Workspace Visual Foundation
date: 2026-11-28
owners: []
tags: [f04, midnight-radiance]
related_specs:
  [openspec/changes/commercial-workspace/specs/commercial-workspace/spec.md]
related_adrs: [ADR-0001]
---

# F04 Commercial Workspace Visual Foundation

## Objective

Give the commercial portal a consistent visual foundation for operational work.

## Scope

### Included

- Midnight Radiance semantic tokens and the reusable catalog in DESIGN.md, including desktop or native layout, interactive states, and loading, empty, error, offline and permission-denied presentations.
- Accessibility, synthetic fixtures, automated scenarios and platform-specific visual evidence.

### Out of scope / Non-goals

- API integration, data persistence, authentication, permission enforcement, financial calculations, new business workflows and a second theme.
- Additional product screens or a native customer record route. Search, refresh and order flows remain outside this delivery.

## Rules and contract

| Item       | Definition                                                                                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | Semantic token roles and visual component inputs defined in DESIGN.md. Use synthetic values and localized labels.                                          |
| Uniqueness | Not applicable. The visual foundation creates no records.                                                                                                  |
| Listing    | Not applicable. List fixtures illustrate presentation and use their supplied items.                                                                        |
| Update     | Not applicable. Views present caller-controlled states.                                                                                                    |
| Deletion   | Not applicable. No record is deleted.                                                                                                                      |
| Errors     | Render distinct loading, empty, failure, offline and permission-denied presentations from supplied state. Availability of retry is supplied by the caller. |

## Acceptance criteria

- [ ] Given a shared token revision, when the workspace is rendered, then the approved surface, text, action and focus roles are visible and the web snapshot can be traced to that revision.
- [x] Given fixture states and keyboard input, when controls are used, then labels, focus, selected and disabled states, dialog focus restoration and feedback can be verified.
- [x] Given loading, empty, failure, offline and permission-denied fixtures, when displayed, then each has distinct text and only supplied actions are available.
- [x] Given equivalent tabular fixtures at wide and narrow widths, when rendered, then the same data and available actions remain reachable.

## Technical constraints

- Product copy is in Brazilian Portuguese. Repository artifacts are in English.
- Use synthetic fixtures. Financial values arrive as integer cents and are displayed in BRL (RN-13). The view receives derived values and action availability.
- Follow repository architecture, SDD/TDD checkpoints and CI. Record dependency approval before any package change.

## Context and references

- Approved Midnight Radiance reference and PRD v1.1 (sections 6, 8, 10 and 13) in the team instructions folder.
- [Design system](../../../DESIGN.md), [ADR 0001](../../adr/0001-midnight-radiance.md) and [repository rules](../../../AGENTS.md).
- PRD prototype reference: [portal and manager app](https://claude.ai/artifact/6SwtbXZLmr9AvERY7dJ9du).

## Pending decisions

None. The separate customer lookup task owns the unresolved wireframe inventory. RED awaits explicit approval.
