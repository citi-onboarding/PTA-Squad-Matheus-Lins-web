---
title: Move the web portal to Midnight Radiance 2 and check responsiveness (#31)
date: 2026-12-06
owners: [thiagoac07]
tags: [f04, design-system, midnight-radiance-2, accessibility, responsive]
related_specs:
  [openspec/changes/midnight-radiance-2-base/specs/commercial-workspace/spec.md]
related_adrs: [ADR-0001, ADR-0002, ADR-0003]
---

# Move the web portal to Midnight Radiance 2 and check responsiveness (#31)

## Objective

`DESIGN.md` v2 (Midnight Radiance 2) was approved on 2026-12-05 (ADR 0003), but
the portal still renders the v1 tokens, components and shell. Every screen must
use the v2 look through shared tokens and components, and work at 390, 768 and
1280 px, so that DistriLux sees the new standard on every screen at the
homologation on 2026-12-10. The web work ships in one pull request (user, 2026-12-06):
the base (tokens, font, shared components, shell, atmosphere) and the migration
of the existing screens. The mobile token pull request (#7) merges first,
because the portal pins its commit.

## Scope

### Included

- **Base — tokens:** the new token groups (glass colours, `gradients`,
  `elevation`, `blur`, `easing`, motion delay) in the mobile
  `src/styles/tokens.json` (canonical, ADR 0001), in a paired mobile PR, and
  their projection in the web by `scripts/sync-design-tokens.mjs`
  (`--shadow-*`, `--blur-*`, `--ease-*`, gradient properties; spacing stays out
  of `@theme`, ADR 0002).
- **Base — font:** Bricolage Grotesque self-hosted (300, 700, 800), after the
  OFL licence check, recorded in an ADR.
- **Base — shared components** in `src/shared/components`, v2 visual contract:
  buttons, inputs, selects, the table that becomes cards, modal, toast,
  customer and order status badges, credit bar, status timeline.
- **Base — shell:** 64 px header, floating sidebar, the status strip
  "Sincronizado com o ERP em …", the account menu and the user card; the
  web-only atmosphere layer and the "Movimento" switch (`html.rm`).
- **Screens:** Entrar, Busca de clientes, Ficha do cliente (crédito,
  títulos vencidos, Atualizar, pedidos do cliente), Novo pedido (montagem,
  barra fixa, envio, diálogo de preço), Meus pedidos, Detalhe do pedido, Não
  encontrado, Erro de rota, Em construção and `/design-system`, plus any screen
  merged to `main` before this pull request (contracts of #21, administration
  of #28). The sign-in screen gets the charged login and the delivery-truck
  transition of `DESIGN.md` §7.
- A responsive check of every screen at 390, 768 and 1280 px, motion on and
  off, keyboard only, with screenshots in the pull request.

### Out of scope / Non-goals

- Changing copy, business rules, routes or API calls: presentation only.
- The manager app (task #27).
- New screens of this sprint (#20, #23, #26): they use the shared v2 components in
  their own tasks.
- Prototype-only items: "Central de telas", "Ver como", US/RN annotations,
  the command palette (not listed in the task), the circuit-board ambient.
- The prototype's "Cancelado" status: it does not exist in the API.
- Lightning strikes on click and the command palette: later work.

## Rules and contract

| Item           | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source         | Root `DESIGN.md` v2. Screens never hand-code v2 values; they use tokens and shared components (ADR 0003). The v1 document is a record only.                                                                                                                                                                                                                                                                                                    |
| Tokens         | Canonical file: mobile `src/styles/tokens.json`; the web projects it with `scripts/sync-design-tokens.mjs` and pins the mobile commit. An existing key is never changed (it would change the app); a value that differs between v1 and v2 becomes a new key.                                                                                                                                                                                   |
| Responsiveness | Tables become cards below 768 px. At 390 px records are glass cards with a 40 % label column, the sidebar becomes the existing "Menu" drop-down in glass (the select option of `DESIGN.md`; user decision of 2026-12-06, so no existing test changes what it verifies), the login hero column is hidden, the mobile action bar is `glass-strong`. At 1000 px the sidebar is 200 px; at 720 px everything stacks. No horizontal page scrolling. |
| Motion         | Follows `prefers-reduced-motion`; the "Movimento" switch (stored locally, `html.rm` class) overrides it. With motion off, the same information is shown.                                                                                                                                                                                                                                                                                       |
| Accessibility  | AA contrast on the real background (glass included); inputs use the full-opacity `control-border`; visible focus; decorative layers `aria-hidden`; toasts announced.                                                                                                                                                                                                                                                                           |
| Performance    | Canvas with at most 44 particles, device pixel ratio capped at 2, paused while the tab is hidden; 60 fps on a mid-range laptop, otherwise the atmosphere goes first.                                                                                                                                                                                                                                                                           |
| Fields         | Not applicable (no data contract changes).                                                                                                                                                                                                                                                                                                                                                                                                     |
| Uniqueness     | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Listing        | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Update         | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Deletion       | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Errors         | Not applicable: error states keep their current copy and behaviour, only their presentation changes.                                                                                                                                                                                                                                                                                                                                           |

## Acceptance criteria

- [ ] Given any existing screen, when it opens at 1280 px, then it uses the v2
      shell and the shared components, with no colour, radius or shadow written in
      the screen itself.
- [ ] Given 390 px, when the seller searches a customer, opens the record and
      builds an order, then there is no horizontal scrolling and records appear as
      cards.
- [ ] Given 768 px, when the manager opens Meus pedidos, then the table becomes
      cards and every piece of information stays visible.
- [ ] Given reduced motion in the system or the "Movimento" switch off, when any
      screen opens, then there is no entrance animation and no atmosphere, and the
      information is the same.
- [ ] Given keyboard only, when the person goes through Entrar, Busca, Ficha and
      Novo pedido, then focus is always visible and reaches every button.
- [ ] Given CI, when the pull request runs, then lint, types and every existing
      test pass, without changing what the tests verify.
- [ ] Given the pull request, when the PM reviews it, then there are screenshots
      of every screen at 390, 768 and 1280 px, motion on and off, and the list of
      what was not tested.

## Technical constraints

- Solo task of 5 points (agreed with the sprint plan as pair work; done by one
  person).
- New libraries (blur, animation) and the font only with approval (ADR 0001):
  the atmosphere and blur use plain canvas and CSS, with no new library.
- Change a test selector only when the screen structure changes, never what the
  test verifies.
- Follow "Verification before calling it done" in `DESIGN.md`.
- Tokens: paired PRs (mobile first, web pins its commit), ADR 0001.

## Context and references

- `DESIGN.md` (Midnight Radiance 2) and ADR 0003, approved by the PM on
  2026-12-05 in web PR #13.
- ADR 0001 (owned components, canonical tokens in the app, paired PRs) and
  ADR 0002 (spacing outside the Tailwind theme).
- PRD: usability NFR (390 px without horizontal scrolling) and accessibility
  NFR (AA and keyboard).
- Active change `openspec/changes/commercial-workspace/` (the v1 shared
  components) and the screen changes up to F09.
- Mobile PR #6 (`DESIGN.v2-mobile.md`) documents the app side; task #27 owns the
  app migration.

## Pending decisions

- [x] Font approval: install `@fontsource-variable/bricolage-grotesque` (OFL,
      self-hosted like Inter and Manrope) and request the ADR 0001 approval in the
      pull request; the PR is not merged without it (user, 2026-12-06).
- [x] Motion default: honour the system `prefers-reduced-motion`, with the
      "Movimento" switch overriding it (user, 2026-12-06, as `DESIGN.md`
      recommends). If the PM decides otherwise, only the switch default changes.
- [x] Paired token PR: this task opens it in the mobile repository, with new
      keys only, and tells the owner of #27 (user, 2026-12-06).
- [x] Pairing: done by one person. One web pull request with the base and the
      screens, paired with the mobile token pull request (user, 2026-12-06,
      replacing the earlier two-PR plan so the portal never looks half-migrated).
- [ ] Not blocking: Sofia (DistriLux) has not seen v2; record her review in
      `DESIGN.md` when it happens.

None blocking: implementation may start through `/openspec-propose`.
