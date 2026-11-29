---
title: F04 Customer Record Redesign
date: 2026-11-28
owners: []
tags: [f04, midnight-radiance]
related_specs: [openspec/changes/customer-lookup/specs/customer-lookup/spec.md]
related_adrs: [ADR-0001]
---

# F04 Customer Record Redesign

## Objective

Make the customer’s commercial and credit information readable and actionable at 390 CSS px and on wide desktop.

## Scope

### Included

- Redesign the web customer record at 390 CSS px and wide desktop using approved visual contracts and synthetic fixtures.
- Retain stakeholder-confirmed identification, commercial details, ERP status, churn, overdue receivables, portal orders, finance and action affordances alongside the PRD-confirmed behavior. Track the source of each behavior.
- Compare the completed record with the original wireframe or Product-approved substitute before full screen acceptance.

### Out of scope / Non-goals

- API integration, data persistence, authentication, permission enforcement, financial calculations, new business workflows and a second theme.
- Additional product screens or a native customer record route. Search, actual ERP refresh, triage upload and order creation flows remain outside this delivery.

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | Clientes breadcrumb, customer name and status, code, CNPJ, segment, city/state, seller, ERP status, available credit, limit, outstanding and overdue amounts. When supplied, overdue value, due date and days late per title, churn band, message, last purchase and calculation dates, and last successful ERP sync date and time. |
| Actions    | Preserve Atualizar do ERP, Novo pedido and Subir documento na triagem and their supplied availability. Confirm targets and interaction states from the reference.                                                                                                                                                                   |
| Uniqueness | Not applicable. The redesign changes presentation only.                                                                                                                                                                                                                                                                             |
| Listing    | Preserve supplied overdue entries and the customer portal orders section with number, date, status and amount. Search by name substring, code or CNPJ and portfolio visibility belong to US-004 context. This task does not implement search or decide new ordering.                                                                |
| Update     | Not applicable. US-003 supplies the reference for refresh and stale-data feedback where shown.                                                                                                                                                                                                                                      |
| Deletion   | Not applicable. No record is deleted.                                                                                                                                                                                                                                                                                               |
| Errors     | Render distinct loading, empty, failure, offline and permission-denied presentations from supplied state. Availability of retry is supplied by the caller.                                                                                                                                                                          |

## Acceptance criteria

- [x] Given an active customer fixture, when the record appears, then the confirmed commercial fields are available, credit is emphasized and BRL values are formatted from cents.
- [x] Given a blocked or inactive customer, when the supplied record is shown, then its status is prominent and New order is unavailable with a visible reason.
- [x] Given supplied overdue and churn records, when shown, then overdue values, dates and days late and the churn band, reason and calculation date are readable.
- [x] Given a supplied record, when the record is displayed, then portal orders have their own section and the three named actions keep their supplied availability.
- [x] Given 390 CSS px or a wide desktop viewport, when the same record is displayed, then all confirmed information and actions remain reachable without horizontal page scrolling.
- [ ] Given an approved reference, when the evidence is reviewed, then every field, action, state and flow in the reference is mapped and verified.

## Technical constraints

- Product copy is in Brazilian Portuguese. Repository artifacts are in English.
- Use synthetic fixtures. Financial values arrive as integer cents and are displayed in BRL (RN-13). The view receives derived values and action availability.
- Follow repository architecture, SDD/TDD checkpoints and CI. Record dependency approval before any package change.

## Context and references

- Approved Midnight Radiance reference and PRD v1.1 (sections 6, 8, 10 and 13) in the team instructions folder.
- [Design system](../../../DESIGN.md), [ADR 0001](../../adr/0001-midnight-radiance.md) and [repository rules](../../../AGENTS.md).
- PRD prototype reference: [portal and manager app](https://claude.ai/artifact/6SwtbXZLmr9AvERY7dJ9du).

## Pending decisions

- [ ] Confirm original 390 CSS px layout, alternate status and risk states, populated overdue titles, empty orders, and exact refresh and action transitions. The official desktop customer example, screen index and adjacent listing have been inspected.
