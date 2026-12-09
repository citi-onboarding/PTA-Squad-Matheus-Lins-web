---
title: ADR-0004
status: proposed
date: 2026-12-06
owners: [thiagoac07]
tags: [design-system, tokens, midnight-radiance-2, font, motion, accessibility]
supersedes: null
superseded_by: null
---

# 0004: Midnight Radiance 2 in the portal: token naming, display font, and motion

## Context

ADR 0003 made Midnight Radiance 2 the visual standard and left its arrival in
the code to later tasks. The change `midnight-radiance-2-base` is that arrival
in the portal, and it had to settle four things that outlive it:

- The mobile `tokens.json` is the canonical token file (ADR 0001) and the
  manager app still renders v1 until its own task (#27). Several v2 values use
  a name that v1 already has with another value (`control` is 8 px in v1 and
  14 px in v2).
- v2 asks for Bricolage Grotesque in headings and the brand. ADR 0001 requires
  approval for any new dependency.
- v2 has an ambient atmosphere (aurora, grain, a canvas constellation with
  lightning). It is decoration, it costs frames, and the manager app has no
  equivalent.
- v2 animates by default, and `DESIGN.md` left the product default open:
  follow the system `prefers-reduced-motion` (recommended) or always animate,
  as the prototype does for presentations.

## Decision

- **Token naming.** v2 enters the canonical token file as new keys only. A v2
  value whose v1 key exists with a different value gets the `-v2` suffix
  (`control-v2`, `card-v2`, `section-title-v2`). No v1 key changes or
  disappears. The web generator projects the new groups: `elevation`,
  `textShadow`, `blur` and `easing` into Tailwind's `@theme`; `gradients` and
  motion delays into `:root`, next to spacing (ADR 0002).
  `tests/architecture/no-v1-classes.test.ts` derives the replaced v1 classes
  from the `-v2` keys and fails if a portal source file still uses one.
- **Display font.** Bricolage Grotesque comes from
  `@fontsource-variable/bricolage-grotesque` (SIL Open Font License 1.1),
  self-hosted like Inter and Manrope, behind `--font-display` with Manrope as
  the fallback. The package is pending the ADR 0001 approval, requested in the
  pull request of this change.
- **Atmosphere.** It is a web-only module in `src/app/portal/atmosphere/`,
  lazy-loaded only on the sign-in and only while motion is on, hidden from
  assistive technology, never capturing input and never carrying information.
  Its budget is fixed: at most 44 particles, a device pixel ratio of at most 2,
  no drawing while the page is hidden. The internal pages do not load it: with
  software rendering a dense table ran at 13 fps with it and 66 fps without
  (measurements in the change's `design.md`, D7). Removing the module removes
  one lazy import and nothing else.
- **Motion default.** Motion follows the system `prefers-reduced-motion`
  (PM decision in task #31). The "Movimento" switch in the account menu
  overrides it in both directions; the choice persists in `localStorage` and
  sets `html.rm`, which stops every animation and unloads the atmosphere.

## Consequences

### Positive

- The manager app keeps rendering v1 from the same token file, with no change
  outside its own task.
- A leftover v1 class in the portal fails a test instead of reaching review.
- The font has a version and a licence in the lockfile, and the portal still
  reads correctly without it.
- The atmosphere can be dropped or throttled without touching any screen.
- People who asked their system for reduced motion get it from the first
  screen, the sign-in included (WCAG 2.3.3).

### Negative

- The token file carries two generations of keys until #27 migrates the
  manager app; a later change must retire the v1 keys and the `-v2` suffix.
- On a presentation machine with Windows "Animation effects" off, the portal
  starts without motion; the presenter turns it on once with the switch.
- One more font file is downloaded on first load.
- The internal pages lose the particles and lightning that `DESIGN.md` draws
  behind every screen.
- The sign-in keeps the atmosphere and still costs frames without a graphics
  card: 17–40 fps with software rendering, against 73–75 on a discrete card.

## Alternatives considered

### Change the v1 keys in place

Shorter names and no suffix, but it changes the manager app's radii and type
outside its task, in a pull request its owner does not review.

### Copy the font files into `public/`

The same bytes, but no version or licence metadata in the lockfile for the ADR
0001 audit.

### Motion always on, with the switch as the only way off

The prototype's behaviour, built first so the motion shows on presentation
machines with animation effects off. Rejected in the review (PM, 2026-12-06):
it ignores an accessibility preference the person already set, and the
presenter can turn motion on with the switch instead.

## References

- OpenSpec change: `openspec/changes/midnight-radiance-2-base/`
- Change summary: [midnight-radiance-2-base](../changes/midnight-radiance-2-base.md)
- [ADR 0001](0001-midnight-radiance.md),
  [ADR 0002](0002-spacing-tokens-outside-tailwind-theme.md),
  [ADR 0003](0003-midnight-radiance-2.md)
- `DESIGN.md`, Ambient atmosphere, Performance budget and Motion
