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
- **Motion.** `motion-preference.ts` keeps motion on unless
  `localStorage["distrilux.motion"]` is `"off"`; the switch sets it and toggles
  `html.rm`, which shortens every animation.
- **Atmosphere.** `src/app/portal/atmosphere/` is lazy-loaded only with motion
  on: aurora, grain, cursor glow, and a canvas constellation with a pointer
  field, lightning, click strikes on empty background, and ambient sparks. The
  maths lives in `atmosphere-physics.ts`, tested without a canvas.
- **Sign-in.** A static glass card first in reading order, a hero column from
  900 px (entrances, typewriter, parallax), a shake on a failed attempt, and
  the delivery-truck transition after a real sign-in.
- **Presentation accounts.** `VITE_DEMO_ACCOUNTS` lists accounts below the
  card. The portal reads no password from its configuration;
  `tests/architecture/demo-password.test.ts` fails if a module does.
- **Screens.** Customer search, customer record, new order, my orders, order
  detail, not found, route error, under construction and `/design-system` use
  v2 classes only. `tests/architecture/no-v1-classes.test.ts` derives the
  replaced v1 classes from the `-v2` tokens and fails on any left.
- **Brand halo.** The `brand-pulse` halo is blurred as it fades. The reference
  values drew a hard brown ring around the yellow tile over the violet glass.

## Resulting behavior

- Every screen shows the v2 look at 390, 768 and 1280 px without horizontal
  scrolling and without axe violations (WCAG 2.1 A and AA).
- Motion is on by default, whatever the operating system asks. The "Movimento"
  switch in the account menu turns it off and the choice survives a reload.
- With motion off there is no atmosphere, no truck, no typewriter and no card
  entrance; the content and its order are the same.
- The atmosphere sits behind the content, is hidden from assistive technology,
  never captures input, and stops drawing while the tab is hidden.
- A press on empty background sends a lightning strike to the pointer; a press
  on a control, card, table, form or menu does not.
- After a real sign-in with motion on, the truck crosses the screen once
  (about 2.1 s) and focus lands on the page heading. A reload or a direct link
  never replays it.
- Below 768 px the navigation and "Sair" open from the "Menu" button. Between
  768 and 1000 px the sidebar shows the brand tile and "DistriLux" without
  "Portal".
- With `VITE_DEMO_ACCOUNTS` set, the sign-in lists each account with its role
  in Portuguese; choosing one fills the e-mail and focuses the password. The
  presenter types the password. Without the configuration the list does not
  render.
- Customer record orders render as cards up to 1024 px, because the table no
  longer fits beside the sidebar at 768 px.

## Impact

- **Mobile repository.** The new token keys live in the mobile `tokens.json`
  (ADR 0001), in a paired pull request. Only new keys: the manager app keeps
  rendering as before. The web pins that commit with `--sync`.
- **Dependencies.** One new package, the display font, which needs the ADR
  0001 approval requested in the pull request. No blur or animation library.
- **Accessibility.** WCAG 2.3.3 (AAA) is not met by default, because the
  system "reduce motion" setting is no longer followed. WCAG 2.2.2 (AA) is met:
  the switch stops every animation. This was the user's decision of 2026-12-06
  for presentations on machines with animation effects disabled.
- **Environment.** One optional variable, `VITE_DEMO_ACCOUNTS`, documented in
  `.env.example` and meant for the git-ignored `.env.local` only. A build made
  with it set embeds those names and e-mails. No credential is read from any
  `VITE_*` value: a one-click sign-in from a local password was built and
  removed before the pull request, because `AGENTS.md` forbids it.
- **API, routes, rules.** No impact. No request, route or business rule changed.
- **Existing tests.** Five e2e tests that verified the v1 layout (header at
  every width, static sidebar position, account button label) were updated to
  the v2 layout.
- **Out of the task's scope, kept on the user's request.** Lightning strikes on
  click, the presentation accounts and the motion default. Each is reported in
  the pull request for the manager to accept or drop.
- **Differences from `DESIGN.md` reported in the pull request.** The workspace
  uses one particle per 60 000 px² (the document says 38 000); the brand halo
  is blurred; `AWAITING_FINANCE` still shows its raw value, because changing it
  is a copy change; the error pages keep their English copy for the same
  reason.

## Validations executed

All ran on 2026-12-06, on Windows with Node 26
(`NODE_OPTIONS=--no-experimental-webstorage`).

| Command                                                                                  | Result                                                                                                      |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                                                      | `All matched files use Prettier code style!`                                                                |
| `pnpm exec prettier --check` on the 74 changed files                                     | `All matched files use Prettier code style!`                                                                |
| `pnpm typecheck`                                                                         | `tsc --noEmit`, no output                                                                                   |
| `pnpm lint`                                                                              | `eslint .`, no output                                                                                       |
| `pnpm test`                                                                              | `Test Files 1 failed, 53 passed (54)`; `Tests 1 failed, 518 passed (519)`                                   |
| `pnpm spec:validate`                                                                     | `Totals: 11 passed, 0 failed (11 items)`                                                                    |
| `pnpm skills:check`                                                                      | 7 `citi-*` and 6 `openspec-*` skills in place                                                               |
| `pnpm test:coverage --exclude tests/generators/sync-design-tokens.test.ts`               | 512 passed; statements 93.95 %, branches 92.15 %, functions 96.57 %, lines 94.83 %                          |
| `pnpm build`                                                                             | built                                                                                                       |
| `pnpm test:e2e`                                                                          | `83 passed (1.7m)`, rerun after the last code change                                                        |
| Browser check against the local API (script, keyboard only, 390/768/1280, motion on/off) | Every screen: horizontal overflow 0, axe violations 0, console errors 0; truck gone in 2.5 s, focus on `h1` |

The one failing unit test is
`tests/generators/sync-design-tokens.test.ts`: `Draft tokens verified. Pin the
committed mobile revision with --sync before merging.` It fails by design until
the mobile token commit exists and the web pins it; `pnpm verify` and
`pnpm test:coverage` therefore do not pass as a whole yet.

Browser check details: sign-in, customer search and results (28 links), customer
record, my orders, order detail, new order, not found, the account menu and the
"Menu" drop-down. With motion on the canvas is present and `html.rm` is absent;
with it off the canvas is absent and `html.rm` is set. The switch flips both,
Escape closes the menu and returns focus to its button. Contrast was checked by
axe on the rendered pages; no screenshot of the local database was saved,
because it holds ERP data. Screenshots in
`docs/changes/assets/midnight-radiance-2-base/` come from the e2e server with
fictional data.

Not tested: Safari and Firefox, a real phone, a screen reader, frame rate on a
low-end laptop, and `backdrop-filter` unsupported.

## Related artifacts

- Proposal: `openspec/changes/midnight-radiance-2-base/proposal.md`
- Specification: `openspec/changes/midnight-radiance-2-base/specs/commercial-workspace/spec.md`
  (MR2-01 to MR2-10)
- Design: `openspec/changes/midnight-radiance-2-base/design.md`
- Tasks: `openspec/changes/midnight-radiance-2-base/tasks.md`
- Task: `docs/tasks/midnight-radiance-2/task.md`
- ADRs: [0001](../adr/0001-midnight-radiance.md),
  [0002](../adr/0002-spacing-tokens-outside-tailwind-theme.md),
  [0003](../adr/0003-midnight-radiance-2.md),
  [0004](../adr/0004-midnight-radiance-2-in-the-portal.md), created by this
  change: it sets a durable token naming rule, adds a dependency, and takes an
  accessibility trade-off

## Usage

To present the portal locally, create `.env.local` (never committed):

```dotenv
VITE_DEMO_ACCOUNTS=Name|email@example.test|SELLER;Other Name|other@example.test|MANAGER
```

Run `pnpm dev`, choose an account on the sign-in and type its password. To turn motion off, open
the account menu and use the "Movimento" switch.

New screens use the shared components and the token utilities; a v2 value that
replaced a v1 one carries the `-v2` suffix.

## Implementation notes

- jsdom has no `AnimationEvent`; `src/shared/testing/animation-event.ts` adds
  one for the tests.
- The e2e preview build reads `.env.local`. Capture screenshots with
  `VITE_DEMO_ACCOUNTS=""` so no local account name reaches an image.
- The truck's "old screen" is a curtain with the sign-in backdrop, not a
  snapshot of the page.
- `e2e/*.spec.ts` repeat the API simulation helpers in each file; sharing them
  is a suggestion for a later change.
- The hero stat "120 clientes" is fixed text from the reference prototype, not
  read from the API.
