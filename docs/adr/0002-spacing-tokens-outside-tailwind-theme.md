---
title: ADR-0002
status: proposed
date: 2026-12-01
owners: []
tags: [f04, design-system, tokens, tailwind]
supersedes: null
superseded_by: null
---

# 0002: Project the spacing tokens outside Tailwind's theme

## Context

ADR 0001 keeps `src/styles/tokens.json` in the mobile repository canonical and generates the web Tailwind 4 projection with `scripts/sync-design-tokens.mjs`. The generator wrote every group into `@theme`, including the spacing tokens as `--spacing-xxs` to `--spacing-xxxl`.

Tailwind 4 resolves the named size utilities, such as `max-w-sm` and `max-w-xl`, from `--spacing-<name>` before its container sizes. With the generated `--spacing-sm: 12px` and `--spacing-xl: 32px`, `max-w-sm` became 12 px instead of 24 rem, and `max-w-xl` became 32 px instead of 36 rem. The sign-in card was 50 px wide, and the provisional and access-denied pages wrapped their titles word by word. Unit tests run in jsdom, which has no layout, so they did not catch it; the PR #6 review found it in the browser.

No web code used the named spacing utilities (`p-sm`, `gap-md`, and so on); components use Tailwind's 4 px scale, which DESIGN.md already follows (`p-4` is 16 px, the `md` token).

## Decision

- The generator writes the spacing tokens as plain CSS variables named `--space-<name>` in a `:root` block, outside `@theme`. Colors, radius, typography, and motion stay in `@theme`.
- Tailwind's numeric spacing scale (4 px steps) remains the utility scale. A component that needs a token by name uses `var(--space-<name>)`.
- The canonical mobile JSON, the web snapshot, and its provenance do not change; only the web projection does, as ADR 0001 allows for platform adapters.
- Future token groups must not be projected into a Tailwind namespace whose names collide with Tailwind's own size keywords (`xs`, `sm`, `md`, `lg`, `xl`, `2xl`, and so on) unless the collision is intended and tested in a browser.
- `tests/generators/sync-design-tokens.test.ts` guards the rule: no named `--spacing-*` inside `@theme`, every spacing token still exposed as `--space-*`, and `--check` still passing against the pinned snapshot.

## Consequences

### Positive

- `max-w-sm`, `max-w-xl`, and the other named sizes behave as the Tailwind documentation says, on every page.
- The token check now runs in `pnpm test`, so a drift between the snapshot and the projection fails CI (ADR 0001 asked for this check, but it was not wired).
- The mobile token file stays the single source; no linked mobile PR is needed.

### Negative

- Named spacing utilities such as `p-sm` are not available on web; authors use the numeric scale or `var(--space-<name>)`.
- Web and mobile name the same spacing tokens differently (`--space-sm` on web, `spacing.sm` in the mobile JSON); the generator is the only mapping.

## Alternatives considered

### Rename the spacing tokens in the mobile JSON

Changing `sm`, `xl`, and the other names in the canonical file would avoid the collision, but the names are correct for mobile and the problem exists only in the Tailwind 4 web adapter. It would also need a linked mobile PR for a web-only concern.

### Replace each affected `max-w-*` with an arbitrary width

Writing `max-w-[24rem]` in the three affected places fixes today's screens but leaves the trap for the next screen that uses a named size.

### Keep `--spacing-*` and redefine `--container-*`

In this build, Tailwind resolved `max-w-sm` from `--spacing-sm` and did not emit `--container-sm` at all. Redefining the container sizes would depend on Tailwind's internal resolution order between the two namespaces, and would keep the colliding names in the theme for every other utility that reads `--spacing-*`.

## References

- [ADR 0001: Adopt Midnight Radiance across the portal and manager app](0001-midnight-radiance.md)
- OpenSpec change `f04-customer-portal`, design D7: [`design.md`](../../openspec/changes/f04-customer-portal/design.md)
- Change summary: [`f04-customer-portal.md`](../changes/f04-customer-portal.md)
- [Tailwind theme variables](https://tailwindcss.com/docs/theme)
