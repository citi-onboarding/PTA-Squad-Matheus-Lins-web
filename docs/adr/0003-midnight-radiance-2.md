---
title: ADR-0003
status: accepted
date: 2026-12-05
owners: []
tags: [design-system, tokens, midnight-radiance-2]
supersedes: null
superseded_by: null
---

# 0003: Adopt Midnight Radiance 2 as the visual standard

## Context

ADR 0001 adopted Midnight Radiance (v1) for the portal and the manager app: a
flat dark-purple system with Manrope headings, and a token architecture where
mobile owns `src/styles/tokens.json` and web projects a pinned snapshot. In
December 2026 an interactive prototype refined the look with glass surfaces,
larger radii, Bricolage Grotesque headings, a floating shell and a motion
system, written up as Midnight Radiance 2 (Charged). v2 keeps the palette,
contrast rules, status mapping and content rules of v1, but explicitly
replaces two v1 rules: "no decorative gradients, glows or glass" and the
Don't on neon glows and decorative animation.

Keeping two design documents side by side, or replacing the old one without
carrying its still-valid rules, would leave contributors unsure which rules
apply. The screens built up to F09 render v1 and must keep working while v2 is
implemented.

## Decision

- Midnight Radiance 2, in the root `DESIGN.md`, is the visual standard of the
  portal and the manager app from 2026-12-05 onwards. Matheus (manager)
  approved it on 2026-12-05 in the review of pull request #13. The client
  (Sofia B.) has not reviewed it yet; her review is recorded in `DESIGN.md`
  when it happens.
- `DESIGN.md` is the single source of truth. Every v1 rule still in force
  (palette, contrast and focus, layout and 390 px rules, content, states,
  component behaviour contracts, domain status mapping) is written in it.
- The v1 text is archived unchanged in
  `docs/design/midnight-radiance-v1-legacy.md`, marked as legacy, only to
  explain the screens built before v2. It is not used for new work; where it
  disagrees with `DESIGN.md`, `DESIGN.md` wins.
- ADR 0001 stays in force for the component and token architecture (owned
  components, mobile-owned canonical tokens, pinned web snapshot, paired PRs,
  dependency approval). This ADR amends only its visual direction: Bricolage
  Grotesque is added for headings and the brand, and Inter 800 replaces
  Manrope for financial values.
- v2 reaches the code only through its own tasks: new token groups (glass,
  elevation, blur, easing, gradients) in the mobile token file and the web
  projection, the self-hosted Bricolage Grotesque font after its licence check,
  and the web-only atmosphere module. Screens use the shared components and do
  not hand-code v2 values. Existing screens migrate in their own tasks.

## Consequences

### Positive

- One document answers every visual question; the legacy file cannot be
  mistaken for a second standard.
- The rules already implemented (status mapping, table-to-card breakpoints,
  Select, DataTable and StatusTimeline contracts) survive the change.
- The richer visual language is approved before implementation starts, so the
  token and component work has a stable target.

### Negative

- Until the v2 tasks land, the product renders v1 while the standard is v2.
- Glass, blur, a new font and an animation layer add rendering, performance and
  accessibility work on both platforms, plus a font asset in mobile that needs
  approval.
- The mobile repository keeps its own `DESIGN.md`, which must be updated to the
  same text in a paired PR.

## Alternatives considered

### Keep v2 as a separate proposal file

Avoids touching `DESIGN.md`, but after the approval it would leave the approved
standard outside the file that `AGENTS.md` names, and two documents competing.

### Replace `DESIGN.md` without carrying v1 rules

The original pull request did this. v2 states that the v1 rules still apply,
so deleting them would drop rules the code already follows, including the
status mapping that `order-tracking-view.ts` cites.

## References

- `DESIGN.md` (Midnight Radiance 2) and `docs/design/midnight-radiance-v1-legacy.md`.
- [ADR 0001](0001-midnight-radiance.md) and [ADR 0002](0002-spacing-tokens-outside-tailwind-theme.md).
- Pull request #13 (`feat/design-system-v2`).
