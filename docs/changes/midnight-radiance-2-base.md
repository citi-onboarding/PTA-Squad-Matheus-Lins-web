---
change_id: midnight-radiance-2-base
date: 2026-12-06
status: in-progress
owners: [thiagoac07]
tags: [F04, design-system, midnight-radiance-2, tokens, accessibility, motion]
related_adrs: [ADR-0001, ADR-0002, ADR-0003, ADR-0004]
openspec_change: openspec/changes/midnight-radiance-2-base/
---

# Move the portal to Midnight Radiance 2

## Objective

`DESIGN.md` v2 (Midnight Radiance 2, ADR 0003) was approved on 2026-12-05, but
the portal still carried the v1 tokens, components, shell and screens. This
change moves the whole portal to v2 in one pull request, so it never looks half
migrated, without changing rules, routes, API calls or workspace copy.

## Change made

- **Tokens.** `scripts/sync-design-tokens.mjs` projects the new v2 keys and the
  new groups (`gradients`, `elevation`, `textShadow`, `blur`, `easing`, motion
  delays) from the mobile `tokens.json`. A v2 value whose v1 key already exists
  gets the `-v2` suffix (`rounded-control-v2`), so the manager app is untouched.
- **Font.** `@fontsource-variable/bricolage-grotesque` 5.3.0 (OFL 1.1),
  self-hosted like Inter and Manrope, behind `--font-display` with a Manrope
  fallback.
- **Shared components.** Same props, roles and texts; only token-backed classes
  changed, and `Card` carries the glass surface. `BrandLockup` and the shell
  `Avatar` are new.
- **Shell.** A floating glass sidebar from 768 px (200 px wide up to 1000 px,
  256 px above), the "Menu" drop-down below 768 px, the status strip, and the
  account menu with the "Movimento" switch.
- **Motion.** `motion-preference.ts` follows the system
  `prefers-reduced-motion` until the switch stores `"on"` or `"off"` in
  `localStorage["distrilux.motion"]`; the result toggles `html.rm`, which
  shortens every animation.
- **Atmosphere.** `src/app/portal/atmosphere/` is lazy-loaded on the sign-in
  only, and only with motion on: aurora, grain, cursor glow, and a canvas
  constellation with a pointer field, lightning, click strikes on empty
  background, and ambient sparks. The internal pages do not load it (frame
  rate, see "Validations executed"). The maths lives in
  `atmosphere-physics.ts`, tested without a canvas.
- **Tables.** `record-styles.ts` closes the header with the lavender 40 % rule
  and draws the 3 px yellow bar on the hovered row, as an inset shadow on its
  first cell. The action column of `DataTable` has a real header cell, named
  "Ações" for assistive technology, so the header band reaches the edge.
- **Sign-in.** A static glass card first in reading order, a hero column from
  900 px (entrances, typewriter, parallax), a shake on a failed attempt, and
  the delivery-truck transition after a real sign-in.
- **Screens.** Customer search, customer record, new order, my orders, order
  detail, not found, route error, under construction, `/design-system`, and
  the screens merged from `main` (contracts of F21, customers at risk of F27)
  use v2 classes only. Contracts keeps its own table and cards, styled through
  the shared `recordStyles`. `tests/architecture/no-v1-classes.test.ts` derives the
  replaced v1 classes from the `-v2` tokens and fails on any left.
- **Typography.** `--font-heading` now starts with Bricolage Grotesque, so
  every page `h1` and section title uses the display face; credit values use
  Inter 800 (`DESIGN.md` "Typography").
- **Brand halo.** The `brand-pulse` halo is blurred as it fades. The reference
  values drew a hard brown ring around the yellow tile over the violet glass.

## Resulting behavior

- Every screen shows the v2 look at 390, 768 and 1280 px without horizontal
  scrolling and without axe violations (WCAG 2.1 A and AA).
- Motion follows the system's reduced-motion preference. The "Movimento"
  switch in the account menu overrides it either way and the choice survives a
  reload.
- With motion off there is no atmosphere, no truck, no typewriter and no card
  entrance; the content and its order are the same.
- The atmosphere exists on the sign-in only. It sits behind the content, is
  hidden from assistive technology, never captures input, and stops drawing
  while the tab is hidden. The internal pages keep the static backdrop with
  motion on or off.
- On the sign-in, a press on empty background sends a lightning strike to the
  pointer; a press on a control, card or form does not.
- A table header ends in a lavender rule; the row under the pointer is tinted
  and shows a yellow bar on its left edge.
- After a real sign-in with motion on, the truck crosses the screen once
  (about 2.1 s) and focus lands on the page heading. A reload or a direct link
  never replays it.
- Below 768 px the navigation and "Sair" open from the "Menu" button. Between
  768 and 1000 px the sidebar shows the brand tile and "DistriLux" without
  "Portal".
- Customer record orders and the contracts list render as cards up to
  1024 px, because their tables no longer fit beside the sidebar at 768 px.

## Impact

- **Mobile repository.** The new token keys live in the mobile `tokens.json`
  (ADR 0001), in a paired pull request. Only new keys: the manager app keeps
  rendering as before. The web pins that commit with `--sync`.
- **Dependencies.** One new package, the display font, which needs the ADR
  0001 approval requested in the pull request. No blur or animation library.
- **Accessibility.** The system reduced-motion preference is honoured from the
  first screen; on a presentation machine with animation effects off, the
  presenter turns motion on with the switch.
- **Environment.** No new variable. A presentation account list on the sign-in
  was built and removed in the review: it was a prototype aid out of scope, and
  a build with it set would embed seller names and e-mails.
- **API, routes, rules.** No impact. No request, route or business rule changed.
- **Existing tests.** Five e2e tests that verified the v1 layout (header at
  every width, static sidebar position, account button label) were updated to
  the v2 layout. After the merge with `main`, the contracts tests expect the
  table from 1024 px instead of 768 px, the e2e customer fixture gained
  `churnRisk: null`, and the menu link "Clientes" is matched exactly because
  "Clientes em risco" now sits beside it.
- **Beyond the task text.** Lightning strikes on a click on empty background
  are kept on the sign-in: they are part of `DESIGN.md` §6 and cost nothing
  while idle.
- **Differences from `DESIGN.md` reported in the pull request.** The internal
  pages have no atmosphere (the document draws it on every screen); the 64 px
  header exists below 768 px only (design D5, open for the PM); the brand halo
  is blurred; `AWAITING_FINANCE` still shows its raw value, because changing it
  is a copy change; the error pages keep their English copy for the same
  reason.
- **Dormant code.** The reduced "workspace" scene of the atmosphere stays in
  the module, tested and unused, so the PM can bring it back by rendering
  `LazyAtmosphere` in `PortalLayout` again.

## Validations executed

All ran on 2026-12-06, on Windows with Node 26
(`NODE_OPTIONS=--no-experimental-webstorage`).

| Command                                                                                  | Result                                                                                                                                                            |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                                                      | `All matched files use Prettier code style!`                                                                                                                      |
| `pnpm verify`                                                                            | exit 0: `tsc --noEmit` and `eslint .` clean; `Test Files 54 passed (54)`, `Tests 517 passed (517)`; `Totals: 11 passed, 0 failed (11 items)`; skills check passed |
| `pnpm test:coverage`                                                                     | `Tests 517 passed (517)`; statements 94.73 %, branches 92.09 %, functions 97.17 %, lines 95.68 %                                                                  |
| `pnpm build`                                                                             | exit 0                                                                                                                                                            |
| `node scripts/sync-design-tokens.mjs --check`                                            | exit 0                                                                                                                                                            |
| `pnpm test:e2e`                                                                          | `83 passed (1.7m)`, rerun after the last code change                                                                                                              |
| Browser check against the local API (script, keyboard only, 390/768/1280, motion on/off) | Every screen: horizontal overflow 0, axe violations 0, console errors 0; truck gone in 2.5 s, focus on `h1`                                                       |

Rerun after the merge with `main` and the review fixes (2026-12-06):
`pnpm format:check` clean; `pnpm verify` exit 0 with `Test Files 58 passed
(58)`, `Tests 611 passed (611)` and `Totals: 13 passed, 0 failed (13 items)`;
`pnpm test:coverage` statements 94.83 %, branches 92.31 %, functions 97.21 %,
lines 95.8 %; `pnpm build` exit 0; `pnpm test:e2e` `94 passed (2.5m)`.

The tokens are pinned to mobile commit `6b9b327`
(`feat/f04-midnight-radiance-2-tokens`). The e2e and the browser check ran
before the pin, which changed only `tokens.provenance.json`: the generated
styles have the same digest.

Browser check details: sign-in, customer search and results (28 links), customer
record, my orders, order detail, new order, not found, the account menu and the
"Menu" drop-down. With motion on the canvas is present and `html.rm` is absent;
with it off the canvas is absent and `html.rm` is set. The switch flips both,
Escape closes the menu and returns focus to its button. Contrast was checked by
axe on the rendered pages; no screenshot of the local database was saved,
because it holds ERP data.

### Review round of 2026-12-07 (frame rate, table, captures)

Gates rerun on the final code: `pnpm format:check` clean; `pnpm verify` exit 0
with `Test Files 58 passed (58)`, `Tests 613 passed (613)` and `Totals: 13
passed, 0 failed (13 items)`; `VITE_DEMO_ACCOUNTS="" pnpm build` exit 0;
`pnpm test:e2e` `94 passed (2.1m)`; `pnpm test:coverage` `Tests 613 passed
(613)`, statements 94.48 %, branches 92.22 %, functions 97.03 %, lines
95.41 %. The coverage run passed on the third attempt: the first two failed
one test that this change does not touch (`CW-02 retains the busy action
name`, `Test timed out in 5000ms`) while the machine was loaded; the same file
alone passes in 0.6 s.

**Frame rate.** Measured in a visible Chrome 158 at 1366 x 768 on the built
portal with a simulated API, counting `requestAnimationFrame` frames for 6 to
8 s while the pointer moves and, on the table, the page scrolls. The machine
is an i5-13450HX with an RTX 4050 and a 74 Hz display, so the weaker machine
was approximated in two ways: software rendering (`--disable-gpu`) and a
processor four times slower (DevTools protocol). "Meus pedidos" with 80 rows,
motion on (fps):

| Case                           | RTX 4050 (74 Hz cap) | Software rendering | CPU 4x slower |
| ------------------------------ | -------------------- | ------------------ | ------------- |
| Before                         | 74                   | 13                 | 34–40         |
| Cut 1: canvas without blend    | 73                   | 17–18              | 33–37         |
| Cuts 1 and 2: aurora still     | 73                   | 41–57              | 36–46         |
| Cut 3: no atmosphere           | 74                   | 63–67              | 37–43         |
| After, the code of this change | 74                   | 66                 | 40            |
| Reference: motion off          | 72–75                | 60–69              | 56–60         |

Only cut 3 reaches 60 fps without a graphics card, so it is the one applied,
and cuts 1 and 2 were dropped with it (nothing left for them to act on). With
the slower processor the table stays near 40 fps with motion on even with the
atmosphere gone, against 56–60 with motion off; the cause was not found and
is not the atmosphere. The sign-in was not changed (the task limits the cuts
to the internal pages): with motion on it measured 73–75 fps on the RTX 4050,
17–40 with software rendering and 50–65 with the slower processor, against
72–75 with motion off in the three modes.

**Table.** In a real browser the header cells compute a 1 px bottom border in
lavender at 40 %, and the hovered row computes the tint and
`inset 3px 0 0` in the primary yellow on its first cell
(`assets/midnight-radiance-2-base/table-row-hover-1366.png`).

**Captures.** `docs/changes/assets/midnight-radiance-2-base/` holds 96
captures named `<screen>-<width>-motion-<on|off>.jpg`: 16 screens at 390, 768
and 1280 px, motion on and off, all from the built portal with a simulated
API and fictional data. Screens: `sign-in`, `customer-search`,
`customer-record` (with the risk block), `new-order`, `order-draft`,
`order-price-review` (dialog), `order-sending`, `my-orders`, `order-detail`,
`contracts`, `customers-at-risk`, `customers-at-risk-contact` (dialog),
`not-found`, `route-error`, `under-construction` and `design-system`. On the
internal pages the two motion states look the same in a still image, because
the atmosphere is gone and the entrances have finished.

**Keyboard pass.** Sign-in, search, record and new order with the keyboard
only, at 1280 px with motion on (`keyboard-1` to `keyboard-8`): every target
was reached with Tab and showed a 2 px solid outline; after the truck the
focus is on the page heading.

**Findings of the round, fixed in the review of 2026-12-07.**

- The customer search results still drew their own v1 surfaces (solid
  `bg-surface` cards and table, `border-divider`). They now take the shared
  `recordStyles`: the glass frame, the header with the lavender rule, the row
  tint with the yellow bar, and glass cards below 768 px. "Pedidos deste
  cliente no portal" already used `DataTable`; "Títulos vencidos" is a list,
  not a table.
- "Pedidos deste cliente no portal" was cut by 40 px inside its frame at
  1280 px with a seven-digit total. It now shows cards up to 1536 px
  (`tableFrom="2xl"`, a new `DataTable` breakpoint); no overflow at 1280 or
  1366 px. The captures `customer-search-*` and `customer-record-1280-*`
  predate this fix.

**Finding left open (not caused by this change).** After "Novo pedido" opens
the order (`/pedidos/:id`), the focus is on the document body, not on the page
heading (`keyboard-7-order-opened-1280.jpg`). It is navigation behaviour from
F05, outside a presentation-only task.

**Not tested.** Safari and Firefox; a real phone; a screen reader; a real
mid-range laptop (the two approximations above stand in for it); a DevTools
performance trace file (frames were counted by script); `backdrop-filter`
unsupported; the administration screens of #28, which had not reached `main`.

## Related artifacts

- Proposal: `openspec/changes/midnight-radiance-2-base/proposal.md`
- Specification: `openspec/changes/midnight-radiance-2-base/specs/commercial-workspace/spec.md`
  (MR2-01 to MR2-09)
- Design: `openspec/changes/midnight-radiance-2-base/design.md`
- Tasks: `openspec/changes/midnight-radiance-2-base/tasks.md`
- Task: `docs/tasks/midnight-radiance-2/task.md`
- ADRs: [0001](../adr/0001-midnight-radiance.md),
  [0002](../adr/0002-spacing-tokens-outside-tailwind-theme.md),
  [0003](../adr/0003-midnight-radiance-2.md),
  [0004](../adr/0004-midnight-radiance-2-in-the-portal.md), created by this
  change: it sets a durable token naming rule, adds a dependency, and fixes the
  motion default

## Usage

Motion follows the system setting. To turn it on or off regardless, open the
account menu and use the "Movimento" switch.

New screens use the shared components and the token utilities; a v2 value that
replaced a v1 one carries the `-v2` suffix.

## Implementation notes

- jsdom has no `AnimationEvent`; `src/shared/testing/animation-event.ts` adds
  one for the tests.
- The truck's "old screen" is a curtain with the sign-in backdrop, not a
  snapshot of the page.
- `e2e/*.spec.ts` repeat the API simulation helpers in each file; sharing them
  is a suggestion for a later change.
- The hero stat "120 clientes" is fixed text from the reference prototype, not
  read from the API.
