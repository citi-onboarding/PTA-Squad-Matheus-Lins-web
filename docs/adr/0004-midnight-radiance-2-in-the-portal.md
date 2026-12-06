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
- v2 animates by default. The portal is presented to the client on machines
  where Windows "Animation effects" is off, which sets
  `prefers-reduced-motion: reduce`.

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
  lazy-loaded only while motion is on, hidden from assistive technology, never
  capturing input and never carrying information. Its budget is fixed: at most
  44 particles, a device pixel ratio of at most 2, no drawing while the page is
  hidden. Removing the module removes one lazy import and nothing else.
- **Motion default.** Motion is on by default, whatever the operating system
  asks. The "Movimento" switch in the account menu is the only way to turn it
  off; it persists in `localStorage` and sets `html.rm`, which stops every
  animation and unloads the atmosphere.
- **No credential in configuration.** The presentation accounts
  (`VITE_DEMO_ACCOUNTS`) carry names, e-mails and roles only. The portal never
  reads a password from a `VITE_*` value; a test fails if a module does.

## Consequences

### Positive

- The manager app keeps rendering v1 from the same token file, with no change
  outside its own task.
- A leftover v1 class in the portal fails a test instead of reaching review.
- The font has a version and a licence in the lockfile, and the portal still
  reads correctly without it.
- The atmosphere can be dropped or throttled without touching any screen.
- The client sees the v2 motion in a presentation on any machine.

### Negative

- The token file carries two generations of keys until #27 migrates the
  manager app; a later change must retire the v1 keys and the `-v2` suffix.
- WCAG 2.3.3 (Animation from Interactions, level AAA) is not met by default,
  because the system "reduce motion" setting is not followed. WCAG 2.2.2 (level
  AA) is met through the switch. A person who needs reduced motion must find
  the switch on first use, and the sign-in animates before they can reach it.
- One more font file is downloaded on first load.
- The canvas atmosphere costs frames on low-end laptops; it was not measured
  on one.

## Alternatives considered

### Change the v1 keys in place

Shorter names and no suffix, but it changes the manager app's radii and type
outside its task, in a pull request its owner does not review.

### Copy the font files into `public/`

The same bytes, but no version or licence metadata in the lockfile for the ADR
0001 audit.

### Follow the system "reduce motion" setting by default

This was the first implementation and it is the more accessible default. It
was replaced on the user's decision of 2026-12-06, because it hid the v2 motion
on the machines used to present the portal. Returning to it is a one-line
change in `src/shared/lib/motion-preference.ts` and is the first option if the
manager or the client rejects the trade-off.

### One-click presentation sign-in from a local password

Built with a `VITE_DEMO_PASSWORD` read only by the development server, then
removed: `AGENTS.md` forbids any credential in a `VITE_*` value, with no
exception for local use.

## References

- OpenSpec change: `openspec/changes/midnight-radiance-2-base/`
- Change summary: [midnight-radiance-2-base](../changes/midnight-radiance-2-base.md)
- [ADR 0001](0001-midnight-radiance.md),
  [ADR 0002](0002-spacing-tokens-outside-tailwind-theme.md),
  [ADR 0003](0003-midnight-radiance-2.md)
- `DESIGN.md`, Ambient atmosphere, Performance budget and Motion
