## 1. SDD

- [x] 1.1 Fill in the task template (`docs/tasks/midnight-radiance-2/task.md`) and resolve its decisions
- [x] 1.2 Write the proposal, the `commercial-workspace` delta spec, the design, and these tasks
- [x] 1.3 Run `openspec validate midnight-radiance-2-base --strict`

## 2. Red

- [x] 2.1 Developer writes the tests for MR2-01 to MR2-07 before production code: generator fixtures, shared components, shell, motion preference, atmosphere, and the Playwright + axe shell checks
- [x] 2.2 Run the narrow tests and record that they fail for the missing behaviour (not for a typo or an import)

## 3. Green

- [x] 3.1 Add the v2 keys to the mobile `src/styles/tokens.json` (new keys only) on a branch from `develop`, and pin that commit in the web with `--sync`
- [x] 3.2 Extend `scripts/sync-design-tokens.mjs` and regenerate `tokens.generated.css`
- [x] 3.3 Add the display font (after approval is requested) and the `--font-display` stack
- [x] 3.4 Move the shared components to the v2 visual contract without changing their API
- [x] 3.5 Build the v2 shell, the "Menu" drop-down, the status strip and the account menu
- [x] 3.6 Add the motion preference, the "Movimento" switch and the `html.rm` rules
- [x] 3.7 Add the lazy atmosphere module
- [x] 3.8 Run `pnpm test` and `pnpm typecheck` until green

## 4. Refactor

- [x] 4.1 Remove duplication and clarify names without changing behaviour
- [x] 4.2 Run `pnpm test`, `pnpm typecheck` and `pnpm lint` again

## 4b. Prototype parity (second cycle)

- [x] 4b.1 Red: tests for the "Shell matches the reference prototype" and "Brand motion follows the motion preference" scenarios
- [x] 4b.2 Green: brand lockup in the sidebar, header below 768 px only, role-colour avatars, account pill with the name, toned status strip, brand keyframes
- [x] 4b.3 Refactor and rerun `pnpm test`, `pnpm typecheck` and `pnpm lint`

## 4c. Charged sign-in (MR2-08)

- [x] 4c.1 Red: sign-in hero, typewriter, conic card, shake, motion off, 390 px
- [x] 4c.2 Green: build the charged sign-in with the atmosphere at login strength
- [x] 4c.2a Red: living atmosphere (drift, cursor glow, pointer field, lightning, click strike, ambient sparks) and sign-in entrances and hero parallax
- [x] 4c.2b Green: implement them, with the workspace at reduced strength
- [x] 4c.2c Red and Green: motion on by default whatever the system asks; only the "Movimento" switch turns it off (MR2-06)
- [x] 4c.2d Red and Green: presentation accounts below the sign-in card from `VITE_DEMO_ACCOUNTS` (MR2-10)
- [x] 4c.2e Red and Green: one-click presentation sign-in in the local development server only, from `VITE_DEMO_PASSWORD` (MR2-10)
- [x] 4c.2f Remove the one-click sign-in: no credential in a `VITE_*` value (`AGENTS.md`); a test fails if any module reads one
- [x] 4c.3 Red and Green: the delivery-truck transition
- [x] 4c.4 Refactor and rerun `pnpm test`, `pnpm typecheck` and `pnpm lint`

## 4d. Existing screens (MR2-09)

- [x] 4d.1 Red: a check that no screen keeps a v1-only class, and the e2e sweep of every screen at 390, 768 and 1280 px
- [x] 4d.2 Green: migrate customer search, customer record, new order, my orders, order detail, not found, route error, under construction and `/design-system`, one commit per screen
- [x] 4d.3 Refactor and rerun the tests

## 5. Consolidation

- [x] 5.1 Browser check against the local API at 390, 768 and 1280 px, motion on and off, keyboard only, with screenshots; record contrast on real pixels and what was not tested
- [x] 5.2 Run `pnpm format:check` on changed files, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.3 Write ADR 0004, `docs/changes/midnight-radiance-2-base.md`, and update both indexes
- [x] 5.4 Review with `citi-review-change` and against the task text
- [ ] 5.5 Open the paired mobile PR and the single web PR (with the font approval request), after confirmation
