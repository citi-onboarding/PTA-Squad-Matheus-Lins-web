---
change_id: customer-lookup-scrollbar
date: 2026-12-11
status: in-progress
owners: [Eduardo Feliciano]
tags: [F04, US-004, RN-08, sprint-3]
related_adrs: [ADR-0003]
openspec_change: openspec/changes/customer-lookup-scrollbar/
---

# Portal scrollbars follow Midnight Radiance 2

## Objective

Task #46 brings the portal scrollbars into Midnight Radiance 2 when reduced viewport space makes them necessary.

## Change made

The global scrollbar rules use a thin standard scrollbar, the control-border thumb, and the opaque canvas track. A rounded WebKit fallback uses text-secondary on hover. The wide sidebar gap changes from 16 px to 14 px at its existing 1000 px threshold.

## Resulting behavior

- In Chromium, the page and nested scroll containers use the same thin scrollbar treatment with 5.12:1 contrast. The fallback hover tokens have 10.24:1 contrast.
- Both role menus fit at 1280 × 768 CSS px. The manager menu also fits at 1024 × 614 and 1092 × 614, where it previously overflowed by 1 px.
- At 819 × 614 CSS px the manager menu keeps its scroll range. The wheel and End scroll it, and Tab reaches Sign Out.

## Impact

The presentation applies to the portal page, sidebar, tables, and dialogs. There is no external service, routing, API, data contract, or environment impact.

New ADR: Not applicable. The reversible presentation change applies the existing ADR 0003 tokens and preserves the established boundaries and dependencies.

## Validations executed

| Command                                                                  | Result                                                                                                            |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                                      | All matched files use Prettier code style.                                                                        |
| `pnpm verify`                                                            | Typecheck, lint, skills check, 1233 tests across 79 files, and all 30 items in strict OpenSpec validation passed. |
| `pnpm test:coverage`                                                     | 95.54% statements, 93.30% branches, 96.92% functions, and 96.49% lines.                                           |
| `pnpm build`                                                             | Build completed. Vite emitted a bundle-size warning.                                                              |
| `pnpm test:e2e --config /tmp/distrilux-f04-evidence/final-playwright.ts` | 149 passed, 2 skipped. The override served the built app on port 49150. The two real-backend cases remain opt-in. |

## Related artifacts

- [Task](../../openspec/changes/customer-lookup-scrollbar/task.md)
- [Proposal](../../openspec/changes/customer-lookup-scrollbar/proposal.md)
- [Specification](../../openspec/changes/customer-lookup-scrollbar/specs/customer-lookup/spec.md)
- [Design](../../openspec/changes/customer-lookup-scrollbar/design.md)
- [Tasks](../../openspec/changes/customer-lookup-scrollbar/tasks.md)
- [Red evidence](../../openspec/changes/customer-lookup-scrollbar/red-evidence.md) and [Green evidence and captures](../../openspec/changes/customer-lookup-scrollbar/green-evidence.md)
- [ADR 0003](../adr/0003-midnight-radiance-2.md)

## Usage

Scroll the page or a nested surface with the wheel or keyboard when content exceeds its available size.

## Implementation notes

The visual matrix used Chromium on Fedora with classic scrollbar emulation and CSS viewport equivalents. Firefox 162 on Fedora passed a standalone check of the standard declarations. Windows, Edge, native browser zoom, the full Firefox portal, and WebKit fallback rendering remain unverified.
