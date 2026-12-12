---
title: "Task #46 — Design system scrollbars"
date: 2026-12-11
owners: [Eduardo Feliciano]
tags: [F04, US-004, RN-08, sprint-3]
related_specs:
  [openspec/changes/f04-customer-portal/specs/customer-lookup/spec.md]
related_adrs: [ADR-0003]
---

# Task #46 — Design system scrollbars

## Objective

Keep scrollbars visually consistent with Midnight Radiance 2 when reduced viewport space makes them necessary.

## Scope

### Included

- Portal page and nested scrollbars, including navigation, tables, and dialogs.
- Minimal sidebar spacing adjustment if baseline measurements show avoidable overflow.

### Out of scope / Non-goals

- Credit bar flicker, shifting text while typing, breakpoint changes, backend, and mobile.

## Rules and contract

| Item       | Definition     |
| ---------- | -------------- |
| Fields     | Not applicable |
| Uniqueness | Not applicable |
| Listing    | Not applicable |
| Update     | Not applicable |
| Deletion   | Not applicable |
| Errors     | Not applicable |

## Acceptance criteria

- [x] Given an overflowing portal surface, when its scrollbar appears, then it uses the design system with at least 3:1 contrast and supports keyboard and wheel scrolling.
- [x] Given a 1280 × 768 CSS px viewport at 100%, when a manager or admin opens the portal, then the sidebar fits.
- [x] Given the manager menu at 1024 × 614 or 1092 × 614 CSS px, when it opens, then it fits without a scrollbar, and at 819 × 614 CSS px the last controls remain reachable by scrolling.
- [x] Given the 1024, 1280, and 1366 width matrix at 100%, 110%, and 125%, when reviewed before and after, then the evidence identifies viewport height, browser, and any zoom approximation.

## Technical constraints

- Use existing tokens, thin scrollbars, and rounded WebKit fallback thumbs with a stronger supported hover state.
- Limit production changes to globals.css and any necessary portal-menu.tsx spacing.
- Use local fixtures and existing Playwright coverage with axe.

## Context and references

- Task #46, completed task #31, F04 / US-004 and RN-08.
- December 11 meeting notes at 38:43–40:16, 42:02, 44:08, and 54:08.
- DESIGN.md and ADR-0003.

## Pending decisions

None.
