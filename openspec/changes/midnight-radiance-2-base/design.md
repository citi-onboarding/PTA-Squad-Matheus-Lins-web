## Context

See `proposal.md` for the why and `specs/commercial-workspace/spec.md` for the
behaviour. Today:

- `scripts/sync-design-tokens.mjs` projects only `colors`, `radius`,
  `typography`, `motion` and `spacing` from the pinned mobile
  `src/styles/tokens.json` (commit `9e3e9e1`) into
  `src/shared/styles/tokens.generated.css`; `--check` verifies the digest and
  the projection, and refuses a working-tree draft.
- The shared components (`workspace-controls.tsx`, `workspace-records.tsx`,
  `credit-progress.tsx`, `button-styles.ts`) use the v1 Tailwind classes
  (`rounded-control` = 8 px, `bg-surface`, and so on).
- The shell is `src/app/portal/portal-layout.tsx` (a header with the brand
  text, the sync line, the user name and Sair) and `portal-menu.tsx` (a static
  sidebar from `lg`, a drop-down below it).
- `globals.css` already shortens animations under `prefers-reduced-motion`.
- Screens build their own classes; they migrate in this same pull request.

## Goals / Non-Goals

**Goals:**

- Every v2 value reachable by name from the pinned mobile tokens, with v1 names
  untouched.
- The shared components and the shell in v2, with their behaviour and tests
  intact, so the screens migrate as a screen-by-screen class swap.
- A motion preference and an atmosphere that respect accessibility and the
  performance budget.

**Non-Goals:**

- The command palette (later work, per the task). Lightning on click was also
  later work in the task; the user asked for it on 2026-12-06 (see D7).

## Decisions

### D1. New token keys only, in a paired mobile PR

The mobile `tokens.json` gains:

- `colors`: `canvas-deep`, `violet-glow`, `violet-deep`, `bar-muted`, `spark`,
  `glass-top`, `glass-bottom`, `glass-strong`, `hairline`, `primary-tint`,
  `primary-ring`, `role-seller`, `role-manager`, `role-finance`, `role-admin`.
- `radius`: `control-v2` 14 px, `card-v2` 28 px, `dialog-v2` 24 px, `button`
  999 px, `table` 20 px, `card-compact` 20 px, `menu` 20 px, `banner` 16 px,
  `trecho` 6 px. Badges use the existing `pill`.
- `typography`: `display`, `display-mobile`, `hero`, `section-title-v2`,
  `subtitle-v2`, `eyebrow`, `kpi-value`, `financial-display-v2`, `label-v2`,
  `chip`.
- `motion`: `press`, `hover`, `menu`, `dialog`, `enter`, `enter-title`,
  `data-grow`, `chart-bar`, `tab-v2`, `overlay-v2`, `toast-v2`,
  `progress-v2`; a `delay` entry where `DESIGN.md` gives one.
- New groups: `gradients`, `elevation`, `textShadow`, `blur`, `easing`, with
  literal values (no `{colors.x}` references, which the generator would have to
  resolve).

The `-v2` suffix marks a v2 value whose v1 key already exists with another
value (the task rule "valor diferente vira chave nova"). Once #27 and this change move
both clients, a later change can retire the v1 keys.

Alternative rejected: changing the v1 keys (`control` 8 → 14 px). It is shorter,
but it changes the manager app outside its task (#27).

### D2. Generator emits the new groups

`generate()` adds, inside `@theme`: `--shadow-<elevation>`,
`--text-shadow-<key>`, `--blur-<key>`, `--ease-<easing>` (Tailwind 4
namespaces, so utilities such as `shadow-card`, `backdrop-blur-glass` and
`ease-standard` exist); and inside `:root`: `--gradient-<key>` and
`--delay-<motion>`. Spacing stays in `:root` (ADR 0002). Motion roles keep
emitting `--duration-*` and `--ease-*` as today. The generator is unit-tested
through `--check` on fixtures, and `midnight-radiance.test.ts` keeps pinning the
digest.

### D3. Font package with Manrope fallback

`@fontsource-variable/bricolage-grotesque` (OFL 1.1) is imported once in
`src/main.tsx` like Inter and Manrope; Vite fingerprints and serves the files
from the portal origin. `--font-display: "Bricolage Grotesque Variable",
"Manrope Variable", system-ui, sans-serif`. The variable file covers 300–800,
so one preload in `index.html` serves the three weights `DESIGN.md` asks for.
The package enters only with the ADR 0001 approval, requested in the PR.

Alternative rejected: copying `.woff2` files into `public/`. Same bytes, but no
version or licence metadata in the lockfile for the ADR 0001 audit.

### D4. Shared components keep their API

`Button`, `Input`, `Select`, `Alert`, `Toast`, `LoadingIndicator`,
`StatusBadge`, `Tabs`, `Modal`, `Card`, `DataTable`, `ResponsiveTable`,
`CreditLimitCard`, `CreditProgress`, `StatusTimeline`, `MobileActionBar` and
`buttonClassName` keep their props, roles and texts; only classes change, and
only to token-backed utilities. `Card` carries the glass surface; a
`BrandLockup` and the shell `Avatar` are added. `DataTable` keeps its 768 px (or 1024, 1280 or 1536 px) breakpoint and renders
the cards as glass with a 40 % label column. `record-styles.ts` holds the
table surfaces for `DataTable` and for screens that render their own table:
the header cells carry the lavender 40 % bottom rule, and a hovered row tints
and draws the 3 px yellow bar as an inset shadow on its first cell, because a
table row does not paint its own box shadow in Chromium. The v1 `components` group of the
tokens is not projected (as today).

The shared `StatusBadge` shows the label and variant it receives; the domain
mapping stays in each feature. `DESIGN.md` v2 adds "Aguardando financeiro" for
`AWAITING_FINANCE`, but today that status shows its raw value and an existing
test (`order-tracking-view.test.ts`) verifies it. Changing it is a copy change,
out of scope for this task, so it is reported to the PM in the PR instead.

### D5. Shell structure

- `PortalLayout`: header (64 px, `canvas-deep` @ 72 % + chrome blur), sidebar,
  content column with the status strip (`SyncIndicator` in pill form) and the
  account menu, then the ERP banner, toasts and the page.
- Sidebar ≥ 768 px: brand lockup, the role name as the group label, the
  `NavLink`s (`aria-current="page"` from React Router), a divider, Sair, the
  user card. Width 200 px up to 1000 px, 256 px above.
- Below 768 px: the same sidebar content opens as a glass drop-down from the
  header's "Menu" button, as today (`aria-expanded`, Escape returns focus,
  outside press closes). The single "Sair" button lives in that panel, so it is
  in the DOM once at every width.
- The account menu (name, role, the "Movimento" switch) uses the same drop-down
  logic.

Decision (user, 2026-12-06): keep the "Menu" drop-down below 768 px instead of
the bottom navigation or select that `DESIGN.md` suggests, because the existing
tests verify that button and the task forbids changing what tests verify. The
drop-down is the v2 equivalent of the "select" option and is recorded in the PR.

Alternatives rejected: a bottom navigation replacing the button (rewrites
existing tests); a bottom navigation next to the button (two paths to the same
pages on a phone).

Open for the PM (review of 2026-12-06): `DESIGN.md` "Layout and shell" lists a
64 px sticky header bar on wide web. The portal shows it only below 768 px and
this change keeps that, for these reasons:

- Everything the wide header could carry already has a place: the brand lockup
  opens the sidebar, and the status strip and the account menu open the
  content column, as `DESIGN.md` itself says of the content column. A wide
  header would be an empty bar or a second brand lockup.
- It would take 64 px of height from every table and form at 1280 x 720, where
  the order screen already scrolls.
- The scenario "Shell matches the reference prototype" (MR2-04) and its e2e
  check verify the header below 768 px only; adding it changes what those
  tests verify.

If the PM wants the bar, the smallest change is to make the existing header
visible from 768 px and move the status strip and the account menu into it;
the sidebar then sticks under it (`top` 64 px + 12 px).

### D6. Motion preference

`src/shared/lib/motion-preference.ts` reads `localStorage["distrilux.motion"]`:
`"on"` or `"off"` wins; without it, motion follows the system. A hook exposes
`{ motion, setMotion }` and toggles `html.rm`. The switch is a button with
`role="switch"` and `aria-checked`, labelled "Movimento", in the account menu.
`globals.css` shortens every animation under `html.rm`. `localStorage` holds
no personal data.

Decision (PM, 2026-12-06, task #31): without a stored choice, motion follows
the system `prefers-reduced-motion`; the switch overrides it in both
directions. The hook also listens to the media query, so a system change
applies at once. An "always on" default was built first and reverted in the
review: it is `DESIGN.md`'s prototype behaviour, not the product default.

### D7. Atmosphere module

`src/app/portal/atmosphere/` is lazy-loaded (`React.lazy`) only on the sign-in
and only when motion is on: a fixed, `aria-hidden`, `pointer-events: none`,
`z-index: -1` container with the aurora and grain layers (CSS), a cursor glow
and a canvas. The constellation is plain canvas 2D: particles =
clamp(18, area / 24 000, 44); DPR = min(devicePixelRatio, 2);
`requestAnimationFrame` stops on `visibilitychange` when hidden and resumes
when visible; one strike every 4.2–7.5 s. A press on the empty background
strikes at the pointer (user request, 2026-12-06). The pure maths lives in
`atmosphere-physics.ts` so it is tested without a canvas. The circuit board is
out.

Decision (task #31, 2026-12-07): the internal pages do not load the
atmosphere. The first version drew it there at reduced strength. The review
measured 20–30 fps with motion on against 60 without, and the task set the
order of cuts, each one measured: (1) drop `mix-blend-screen` from the canvas,
(2) keep the aurora still, (3) do not load the atmosphere in the workspace.
Measured on "Meus pedidos" with 80 rows at 1366 x 768, pointer moving and page
scrolling, frames counted with `requestAnimationFrame` (fps):

| Case, motion on         | RTX 4050 (74 Hz cap) | Software rendering | CPU 4x slower |
| ----------------------- | -------------------- | ------------------ | ------------- |
| Before                  | 74                   | 13                 | 34–40         |
| Cut 1                   | 73                   | 17–18              | 33–37         |
| Cuts 1 and 2            | 73                   | 41–57              | 36–46         |
| Cut 3                   | 74                   | 63–67              | 37–43         |
| After, the shipped code | 74                   | 66                 | 40            |
| Reference: motion off   | 72–75                | 60–69              | 56–60         |

The rows "Cut 1" to "Cut 3" were measured by switching each effect off in
the running page; "After" is the code of this change. Only cut 3 reaches 60 fps without a graphics card, so cuts 1 and 2 were not
kept: with no atmosphere in the workspace they have nothing to act on, and the
sign-in keeps the full effect. Under the slower processor the atmosphere is
not the bottleneck: the gap to motion off stays with it gone, and its cause
was not found. The sign-in with motion on measured 73–75 fps on the RTX 4050,
17–40 with software rendering and 50–65 with the slower processor; the task
asks for cuts in the internal pages only, so it is reported, not changed.

The reduced "workspace" scene (55 % strength, a strike every 14–23 s, one
particle per 60 000 px²) stays in the module, tested and unused, so that the
PM can bring it back by rendering `LazyAtmosphere` in `PortalLayout` again.

Alternative rejected: cuts 1 and 2 only. They keep the particles and lightning
behind the data, but stay at 41–57 fps in the software-rendering run.

### D7b. Sign-in and truck

- The sign-in is a static glass card, first in reading order, and a hero column
  from 900 px (`sign-in-hero.tsx`: entrances, typewriter, pointer parallax).
- After a real sign-in with motion on, the navigation carries
  `state: { truck: true }`. `PortalLayout` renders `TruckTransition` over the
  already rendered page, then clears the state and focuses the page `h1`. A
  reload or a direct link never replays it. The old screen is a curtain with the
  sign-in backdrop clipped behind the truck, not a snapshot of the real page.
- The presentation account list below the card (a prototype aid, like "Ver
  como") was built and then removed in the review (PM, 2026-12-06): it is out
  of the task's scope, and a build with it set would embed seller names and
  e-mails in the bundle.

### D8. ADR 0004

A new ADR records: the v2 token groups and naming rule (D1, D2), the font and
its OFL check (D3), and the atmosphere as a web-only, lazy, removable module
(D7), plus the motion default (D6). ADR 0003 stays as the visual decision.

### D9. Tests

- Generator: fixture-based tests for the new custom properties and the
  unchanged v1 ones; `--check` keeps guarding drift.
- Components: Testing Library on behaviour and token-backed classes (pill,
  full-opacity border, `aria-live`, focus trap), the existing tests unchanged.
- Shell: role links, `aria-current`, user card, status strip texts, account
  menu keyboard, the "Menu" drop-down below 768 px.
- Motion: default from the system, override and persistence, `html.rm`.
- Atmosphere: on the sign-in only, hidden from assistive technology, absent
  with motion off and on the internal pages,
  particle and DPR caps, pause on `visibilitychange` (canvas and rAF stubbed).
- Playwright + axe: the shell at 390, 768 and 1280 px without horizontal
  scrolling, keyboard path, motion on/off.

## Risks / Trade-offs

- [One larger pull request is slower to review, and the new screens of #20, #23
  and #26 wait longer for the base] → commits are split base / sign-in / each
  screen so the reviewer can read them in order; the user chose this over two
  pull requests on 2026-12-06 so the portal never looks half-migrated.
- [Backdrop blur cost on low-end laptops] → solid fallbacks per `DESIGN.md`
  when `backdrop-filter` is unsupported; the atmosphere went first when the
  frames dropped: the internal pages do not load it (D7).
- [The font approval may not come in time] → the fallback chain keeps Manrope;
  dropping the package removes only one import and one preload.
- [Token PR conflicts with #27] → only new keys; the owner of #27 is told
  before the mobile PR opens.
- [Contrast on moving backgrounds] → measured on real pixels in the browser
  check; inputs never rely on the hairline.
