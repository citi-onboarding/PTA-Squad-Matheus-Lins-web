---
change_id: commercial-workspace
date: 2026-11-28
status: in-progress
owners: []
tags: [f04, midnight-radiance]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/commercial-workspace/
---

# Commercial workspace and Midnight Radiance foundation

## Objective

Provide a reusable visual foundation for the commercial portal.

## Change made

The workspace uses versioned Midnight Radiance tokens and fixture-backed controls, records and recovery states. The variants cycle added an actionable card, tertiary button, field help, disabled/read-only input, semantic banners and status badges, and dismissible error toast.

## Resulting behavior

The fixture-driven presentation exposes the supplied information and relevant actions at supported widths. Pending, unavailable or restricted data receives explicit feedback where the change contract specifies it.

## Impact

The change affects the web presentation layer. API, authentication and business rules are outside the visual proposal. Use the paired token revision when rolling the foundations forward or back.

## Validations executed

`pnpm verify` passed with 87 Vitest tests, lint, typecheck, strict OpenSpec and skill checks. The focused REFACTOR rerun passed 20 cases, including all eight web variant regressions. `pnpm format:check`, `pnpm test:coverage` (97.44% of lines) and `pnpm build` passed. `pnpm test:e2e` passed all seven Chromium cases. See `web-playwright.log` and `web-browser-inspection.log` for both record viewports, keyboard, focus return and sampled contrast. The user authorized the variant REFACTOR on 2026-11-29. The review preserved the approved implementation. Focused RED, GREEN and final gate logs are in `Intruções/F04-evidencias/consolidacao/` and its `validacao-final/` directory. Remote CI and merge remain pending.

## Related artifacts

- [OpenSpec proposal](../../openspec/changes/commercial-workspace/proposal.md)
- [Design](../../openspec/changes/commercial-workspace/design.md)
- [Specification](../../openspec/changes/commercial-workspace/specs/commercial-workspace/spec.md)
- [Tasks](../../openspec/changes/commercial-workspace/tasks.md)
- [ADR 0001](../adr/0001-midnight-radiance.md)
- [Midnight Radiance](../../DESIGN.md)

- Rendered evidence: [1440 px customer record](assets/f04/customer-record-1440.png) and [390 px customer record](assets/f04/customer-record-390.png).

## Usage

The catalog is available at `/design-system` and illustrates the supported components. It is public and fixture-only, outside the F01 session layout, because `/` now redirects to the role home page.

## Implementation notes

The web projection consumes the canonical mobile snapshot. The manifest pins mobile commit `9e3e9e164cb6f9e8c64eea981e8f2fabc890fe61`. The committed mobile JSON and web snapshot matched byte for byte, and `node scripts/sync-design-tokens.mjs --check` verified the digest and generated CSS.

The requester approved the Midnight Radiance visual proposal and reported forwarding it for validation on 2026-11-29. Feedback and confirmation of client receipt are pending.
