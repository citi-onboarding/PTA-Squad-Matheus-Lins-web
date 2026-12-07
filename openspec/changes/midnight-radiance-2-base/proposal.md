## Why

`DESIGN.md` v2 (Midnight Radiance 2) became the portal standard on 2026-12-05
(ADR 0003), but the code still carries only the v1 tokens, the v1 shared
components and the v1 shell, so no screen can follow v2 without hand-coding
values, which the design system forbids. This change is task #31 in one web pull
request: the base and the migration of every existing screen, including the
charged sign-in, so the portal shows v2 everywhere at the homologation on
2026-12-10 and the new screens of #20, #23 and #26 are born in v2.

## What Changes

- The canonical mobile token file gains the v2 groups, in a paired mobile PR
  with new keys only (ADR 0001): glass and role colours, `gradients`,
  `elevation`, `textShadow`, `blur`, `easing`, the v2 radii, type roles and
  motion roles, and motion delays. No existing key changes, so the manager app
  does not change.
- `scripts/sync-design-tokens.mjs` projects the new groups as CSS custom
  properties (`--shadow-*`, `--text-shadow-*`, `--blur-*`, `--ease-*`,
  `--delay-*`, `--gradient-*`); spacing stays outside `@theme` (ADR 0002). The
  web pins the mobile commit.
- Bricolage Grotesque is self-hosted (300, 700, 800) for headings and the brand,
  with Manrope as the first fallback; the OFL licence check is recorded in a new
  ADR. Its package enters only with the approval ADR 0001 requires.
- The shared components move to the v2 visual contract (pill buttons, 44 px
  fields with the full-opacity control border and the yellow halo, glass cards,
  the v2 table and its 390 px glass cards, glass-strong modal and toast, pill
  status badges, the energy credit bar, the v2 timeline), keeping their
  behaviour, props and accessible names.
- The portal shell moves to v2: 64 px header, floating glass sidebar with the
  brand lockup, the role group, the nav items and the user card, a status strip
  with the real ERP sync time, and an account menu. Below 768 px the sidebar
  opens as a glass drop-down from the existing "Menu" button.
- Motion follows `prefers-reduced-motion`; a "Movimento" switch overrides it,
  is stored locally and applies the `html.rm` class.
- A web-only, lazy-loaded atmosphere layer (aurora, grain and the electric
  constellation canvas) sits behind content, `aria-hidden`, with at most 44
  particles, a device pixel ratio capped at 2 and a pause while the tab is
  hidden. It is rendered on the sign-in only, and not when motion is off.
- The sign-in screen becomes the charged login of `DESIGN.md` §7: the hero
  column (eyebrow, typewriter sentence, paragraph, stat pills, hidden below
  900 px), the static glass card with the rotating conic border, the shake on a
  wrong password, the login-strength constellation, and the delivery-truck
  transition after a real sign-in. Its form, messages and redirects stay.
- Every existing screen moves to the v2 classes through the shared components,
  with the same copy, fields, actions, states and routes.

**Non-goals:** changing rules, routes, API calls or the copy of the
workspace screens (the sign-in hero copy comes from `DESIGN.md` and the reference
prototype); the manager app (#27); the new screens of #20, #23 and #26; the
command palette, the circuit-board ambient; the prototype's "Central de
telas", "Ver como", annotations and the "Cancelado" status. Lightning strikes
on click were a non-goal of the task and entered on the user's request of
2026-12-06, to match the reference; this is reported in the pull request.

## Capabilities

### New Capabilities

None. The presentation of the portal workspace is the existing
`commercial-workspace` capability.

### Modified Capabilities

- `commercial-workspace`: adds the Midnight Radiance 2 base, its tokens and
  font, the v2 shared components, the v2 shell, the motion preference and the
  atmosphere layer. Its active change `commercial-workspace` (v1) is not
  archived yet, so this delta only adds requirements, under new names.

## Impact

- **Business:** every screen can adopt the approved v2 look through shared
  pieces, and the new sprint screens are born in v2. Copy, rules and data stay
  the same (US-002, US-004, RN-13).
- **API contract:** none. No request, response or route changes.
- **Security:** none. No secret, `VITE_*` value or new network call; the font is
  served from the portal itself, not from Google Fonts.
- **Accessibility:** AA contrast kept on glass, full-opacity control borders,
  visible focus, decorative layers hidden from assistive technology, announced
  toasts, and a motion switch.
- **Dependencies:** `@fontsource-variable/bricolage-grotesque` (OFL), pending
  the ADR 0001 approval. No blur or animation library.
- **Mobile:** a paired PR adds keys to `src/styles/tokens.json`; the owner of
  #27 is told. Existing keys are untouched.
- **Code:** `scripts/sync-design-tokens.mjs`, `src/shared/styles/*`,
  `src/shared/components/*`, `src/app/portal/*`,
  `src/features/sync-status/components/sync-indicator.tsx` (the status strip),
  `index.html` (font preload), `docs/adr/0004-*.md`.
