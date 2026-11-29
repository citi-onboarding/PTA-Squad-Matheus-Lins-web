---
change_id: customer-lookup
date: 2026-11-28
status: in-progress
owners: []
tags: [f04, midnight-radiance]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/customer-lookup/
---

# Customer record in Midnight Radiance

## Objective

Make the customer’s available credit, risk and commercial context readable at 390 px and desktop.

## Change made

The record groups the official desktop wireframe information into an identity header, financial summary, risk, overdue titles and orders. It uses the template controls, BRL formatting and fixtures with explicit restrictions.

## Resulting behavior

The fixture-driven presentation exposes the supplied information and relevant actions at supported widths. Pending, unavailable or restricted data receives explicit feedback where the change contract specifies it.

## Impact

The change affects the web presentation layer. API, authentication and business rules are outside the visual proposal. Use the paired token revision when rolling the foundations forward or back.

## Validations executed

`pnpm verify` passed with 87 Vitest tests, lint, typecheck, strict OpenSpec and skill checks. The focused REFACTOR rerun passed 20 cases, including all eight web variant regressions. `pnpm format:check`, `pnpm test:coverage` (97.44% of lines) and `pnpm build` passed. `pnpm test:e2e` passed all seven Chromium cases. See `web-playwright.log` and `web-browser-inspection.log` for both record viewports, keyboard, focus return and sampled contrast. The user authorized the variant REFACTOR on 2026-11-29. The review preserved the approved implementation. Focused RED, GREEN and final gate logs are in `Intruções/F04-evidencias/consolidacao/` and its `validacao-final/` directory. Remote CI and merge remain pending.

## Related artifacts

- [OpenSpec proposal](../../openspec/changes/customer-lookup/proposal.md)
- [Design](../../openspec/changes/customer-lookup/design.md)
- [Specification](../../openspec/changes/customer-lookup/specs/customer-lookup/spec.md)
- [Tasks](../../openspec/changes/customer-lookup/tasks.md)
- [ADR 0001](../adr/0001-midnight-radiance.md)
- [Midnight Radiance](../../DESIGN.md)

- Rendered evidence: [1440 px customer record](assets/f04/customer-record-1440.png) and [390 px customer record](assets/f04/customer-record-390.png).

## Usage

Open `/clientes/C0016`. The query parameter `cenario` accepts `bloqueado`, `inativo`, `erp-indisponivel`, `titulos-vencidos`, `sem-acesso` and `sem-valor`.

## Implementation notes

The actions are visual handoffs. The later team-edition navigable reference informed the approved offline presentation. The PRD comparison records states and transitions that are incomplete in that edition. The portal record remains fixture-backed.

The requester approved the Midnight Radiance visual proposal and reported forwarding it for validation on 2026-11-29. Feedback and confirmation of client receipt are pending.
