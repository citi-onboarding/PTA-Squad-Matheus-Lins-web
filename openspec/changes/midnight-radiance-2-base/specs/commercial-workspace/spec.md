## ADDED Requirements

### Requirement: MR2-01 Midnight Radiance 2 design tokens from the canonical source

The portal SHALL take every Midnight Radiance 2 value (glass and role colours, gradients, elevations, text glow, blurs, easings, v2 radii, v2 type roles, v2 motion roles and delays) from the canonical mobile token file at a pinned, verified revision, and SHALL expose them to the interface by name. The v1 values that already exist SHALL keep their names and values, so the manager app is unchanged by this change (ADR 0001, ADR 0002, ADR 0003).

#### Scenario: v2 values reach the portal by name

- **WHEN** the portal styles are generated from the pinned token revision
- **THEN** the glass, elevation, text glow, blur, easing, delay and gradient values of `DESIGN.md` v2 are available by name, and spacing stays outside the utility theme

#### Scenario: v1 values keep their names and values

- **WHEN** the v2 token revision is compared with the previous pinned revision
- **THEN** every token that existed before has the same name and value, and every v2 value that differs from v1 has a new name

#### Scenario: A drifted or unpinned projection is rejected

- **WHEN** the generated styles no longer match the pinned token revision, or the revision is a working-tree draft
- **THEN** the token check fails before the change can merge

### Requirement: MR2-02 Display typeface served by the portal

Headings and the brand SHALL use the Bricolage Grotesque display typeface served by the portal itself, never by a third-party font service, with Manrope and then the system sans as fallbacks. Body text, controls and numbers SHALL keep Inter (`DESIGN.md` v2, Typography).

#### Scenario: Display face without a third-party request

- **WHEN** a page of the portal loads
- **THEN** headings and the brand request the display typeface from the portal's own origin, and no font is requested from another origin

### Requirement: MR2-03 v2 shared controls keep their behaviour

The shared buttons, fields, selects, badges, alerts, modal, toast, tables, credit bar and status timeline SHALL present the v2 visual contract through named tokens, and SHALL keep every behaviour, label, accessible name and announcement they already have (CW-02, CW-05). Inputs and selects SHALL show the control border at full opacity, so the boundary keeps at least 3:1 against its surface (`DESIGN.md` v2, Contrast on glass).

#### Scenario: Pill actions with their states

- **WHEN** a primary, secondary or tertiary action renders, is busy, or is disabled
- **THEN** it is a pill with the v2 style for its variant, a busy action keeps its name and cannot repeat, and a disabled action looks and behaves disabled

#### Scenario: Field boundary and focus

- **WHEN** a labelled field renders, receives focus, or reports an error
- **THEN** its boundary uses the full-opacity control border, focus adds the yellow border and halo, and an error keeps its label and associated message

#### Scenario: Floating feedback is announced

- **WHEN** a toast appears or a dialog opens
- **THEN** the toast is announced politely and can be dismissed, and the dialog keeps its title, focus trap, Escape and focus return

#### Scenario: Status badges as labelled pills

- **WHEN** a status badge is shown with a label and a semantic variant
- **THEN** it appears as a pill with that label and the surface and text of that variant, and never by colour alone

#### Scenario: Records become glass cards on narrow screens

- **WHEN** a shared data table renders below its breakpoint
- **THEN** each row becomes a labelled glass card with the same fields, statuses and row action, with no horizontal page scrolling

#### Scenario: Table header rule and row highlight

- **WHEN** a shared data table, or a screen table built from the shared record styles, renders as a table
- **THEN** its header cells carry a lavender rule at 40 % under them, and a hovered row shows the yellow tint with a 3 px yellow bar inside its first cell (`DESIGN.md` v2, Table and Row highlight)

### Requirement: MR2-04 v2 portal shell

Every internal page SHALL open in the v2 shell, matching the reference prototype the design system was written from: a 64 px header below 768 px, a floating glass sidebar with the brand lockup, the role group label, the pages the role may open (RN-08) with the current page marked, "Sair", and a user card with the initials, name and role name; and a content column that opens with the status strip and the account menu (US-002, US-004, PRD 4.2).

#### Scenario: Navigation marks the current page

- **WHEN** a signed-in user opens an internal page at 1280 px
- **THEN** the sidebar lists only the pages the role may open, the current page is marked as current to assistive technology, and the user card shows the initials, name and role name

#### Scenario: Status strip shows the real sync time

- **WHEN** the last ERP sync is known
- **THEN** the status strip reads "Sincronizado com o ERP em" followed by the real date and time in the portal's current wording, and when the sync is unavailable or never happened it says so in the warning variant without inventing a time

#### Scenario: Account menu from the keyboard

- **WHEN** the user opens the account menu with the keyboard and presses Escape
- **THEN** the menu shows the user's name, role and "Sair", closes on Escape, and focus returns to the menu button

#### Scenario: Shell matches the reference prototype

- **WHEN** a signed-in user opens an internal page
- **THEN** the brand lockup (tile with the lightning mark, "DistriLux", divider, "Portal" and its dot) sits at the top of the sidebar, and the header bar that carries the "Menu" button and the brand is shown only below 768 px
- **AND** the avatars in the user card and in the account menu button are filled with the role colour (seller lavender, manager yellow, finance green, admin rose) with `canvas` initials
- **AND** the account menu button is a pill with the avatar, the user's name and a chevron, and its accessible name contains both "Menu da conta" and the user's name
- **AND** the status strip text takes its tone colour: green when synced, yellow in the warning variant, rose when the ERP is down

#### Scenario: Brand motion follows the motion preference

- **WHEN** motion is on
- **THEN** the brand tile pulses, the area word shimmers and its dot breathes, using keyframes that the `html.rm` rule switches off

### Requirement: MR2-05 Responsive shell

The shell SHALL fit 390, 768 and 1280 px without horizontal page scrolling. Below 768 px the sidebar SHALL become a glass drop-down opened by the labelled "Menu" button, with the same pages and "Sair", which Escape closes returning focus to the button (the existing behaviour, kept so that no existing test changes what it verifies); from 768 px to 1000 px the sidebar SHALL be 200 px wide, and its brand lockup SHALL show only the tile and "DistriLux" so that nothing is cut; above 1000 px it SHALL be 256 px wide (`DESIGN.md` v2, Responsive).

#### Scenario: Menu drop-down at 390 px

- **WHEN** an internal page opens at 390 px and the user opens the "Menu" button
- **THEN** the same pages and "Sair" are reachable, the current page is marked, Escape closes the menu and returns focus to the button, and the page does not scroll horizontally

#### Scenario: Narrow sidebar at tablet widths

- **WHEN** an internal page opens at 768 px
- **THEN** the sidebar is shown at its narrow width and the page does not scroll horizontally
- **AND** the sidebar's brand lockup hides its divider and the "Portal" word below 1000 px, so no part of it is cut by the sidebar's edge

### Requirement: MR2-06 Motion preference and the "Movimento" switch

Motion SHALL follow the operating system's reduced-motion preference by default (`prefers-reduced-motion`), as `DESIGN.md` recommends and the task decided. A "Movimento" switch SHALL override the system in both directions; it SHALL be remembered on the device and SHALL expose its state to assistive technology. With motion off there SHALL be no entrance animation, no transition and no atmosphere, and the same information SHALL be shown (`DESIGN.md` v2, Motion control and reduced motion).

#### Scenario: Motion follows the system by default

- **WHEN** the system asks for reduced motion and the user never used the switch
- **THEN** motion is off, the switch shows it as off, and no page animates or shows the atmosphere

- **WHEN** the system does not ask for reduced motion and the user never used the switch
- **THEN** motion is on and the sign-in and internal pages animate

#### Scenario: The switch overrides the system and is remembered

- **WHEN** the user turns the switch on or off and later reloads the portal
- **THEN** motion stays as the user chose, whatever the system asks

#### Scenario: Same information with motion off

- **WHEN** a page renders with motion off
- **THEN** it shows the same text, values, statuses and actions as with motion on

### Requirement: MR2-07 Decorative atmosphere layer

The sign-in SHALL show the atmosphere (aurora, grain and the electric constellation) only when motion is on. The internal pages SHALL NOT render or load it, whatever the motion preference, so that a dense table keeps its frame rate on a mid-range laptop (`DESIGN.md` v2, Performance budget: drop the ambient layer first). It SHALL sit behind the content, SHALL be hidden from assistive technology, SHALL never capture input or carry information, SHALL draw at most 44 particles at a device pixel ratio of at most 2, and SHALL stop drawing while the page is hidden (`DESIGN.md` v2, Ambient atmosphere and Performance budget). The aurora SHALL drift on its 32 s loop and a cursor glow SHALL follow the pointer on devices that hover. The constellation particles SHALL vary in size and speed, bounce off the edges, and, inside the pointer field, be repelled, brighten and turn their links into flickering sparks with arcs from the pointer. Lightning SHALL strike at random intervals with branches and sparks, and a click on empty background, never on a control, card, table, form or menu, SHALL send a strike to that point. Fourteen ambient sparks SHALL rise slowly. A strike SHALL come every 4.2 to 7.5 s with 9 sparks. The module MAY keep the reduced workspace scene (a strike every 14 to 23 s with 4 sparks, one particle per 60 000 px²) as long as no page renders it.

#### Scenario: Atmosphere behind content and hidden from assistive technology

- **WHEN** the sign-in renders with motion on
- **THEN** the atmosphere is present behind the content, hidden from assistive technology, and clicks on content reach the content

#### Scenario: No atmosphere on the internal pages

- **WHEN** a signed-in user opens an internal page with motion on, or turns motion on from the switch
- **THEN** no atmosphere is rendered and the page keeps its backdrop, glass surfaces and brand motion

#### Scenario: No atmosphere with motion off

- **WHEN** the switch turns motion off
- **THEN** the atmosphere is not rendered

#### Scenario: Budget and pause

- **WHEN** the constellation runs on a large, high-density screen, and then the page becomes hidden
- **THEN** it draws at most 44 particles at a pixel ratio of at most 2, and it stops drawing frames while the page is hidden

#### Scenario: Living aurora and cursor glow

- **WHEN** a page with the atmosphere renders with motion on
- **THEN** the aurora carries its drift animation and a cursor glow follows the pointer, both hidden from assistive technology

#### Scenario: Constellation reacts to the pointer

- **WHEN** the pointer moves near particles
- **THEN** those particles are pushed away from it, slowed back by damping, kept inside the screen by bouncing off its edges, and brightened in proportion to their distance from the pointer

#### Scenario: Lightning at the scene's rate

- **WHEN** the atmosphere runs on the sign-in
- **THEN** the next strike comes 4.2 to 7.5 s later with 9 sparks; each bolt is a branched midpoint-displacement path that lives 420 to 680 ms

#### Scenario: A click on empty background strikes, a click on a control does not

- **WHEN** the user clicks empty background, and then clicks a field, a button or a card
- **THEN** the first click sends a strike to the pointer and the second does not

### Requirement: MR2-08 Charged sign-in

The sign-in screen SHALL follow the charged login of `DESIGN.md` §7 and the reference prototype, keeping its form, labels, messages and redirects (US-001): from 900 px a hero column with the eyebrow "Portal de pedidos · DistriLux", the sentence "Do pedido ao ERP," with a typewriter payoff cycling "sem retrabalho", "com crédito checado", "em segundos" and "sem planilha", a short paragraph and three stat pills; a static glass card with the brand lockup, the "Entrar no portal" heading, the line "Use o e-mail e a senha da DistriLux." and a rotating conic border; the atmosphere behind both while motion is on; and, after a real successful sign-in only, the decorative delivery-truck transition. Below 900 px the hero column SHALL be hidden. The card SHALL enter with the pop animation and the hero items with the rise cascade, once; the hero column SHALL follow the pointer by at most 12 px horizontally and 8 px vertically, and the card SHALL never move with the pointer. With motion off the typewriter SHALL show the first payoff statically and the conic border, shake, entrances, parallax and truck SHALL not run.

#### Scenario: Hero and card at 1280 px

- **WHEN** the sign-in screen opens at 1280 px with motion on
- **THEN** the hero column shows the eyebrow, the sentence with its payoff, the paragraph and the stat pills, the card shows the brand lockup, the heading, the help line and the same e-mail and password fields and "Entrar" button, and the atmosphere is rendered behind them, hidden from assistive technology

#### Scenario: Entrances and hero parallax

- **WHEN** the sign-in screen opens with motion on and the pointer moves
- **THEN** the card pops in and the hero items rise in a cascade, the hero column shifts toward the pointer by at most 12 px horizontally and 8 px vertically, and the card does not move; with motion off none of this runs

#### Scenario: Typewriter respects motion

- **WHEN** motion is off
- **THEN** the payoff reads "sem retrabalho" without changing, and the full sentence is exposed to assistive technology as one heading

#### Scenario: Wrong password shakes the card and keeps the message

- **WHEN** the API rejects the credentials with 401 and motion is on
- **THEN** the card shakes once and the alert still reads "E-mail ou senha incorretos"

#### Scenario: Hero hidden on a phone

- **WHEN** the sign-in screen opens at 390 px
- **THEN** only the card is shown, with no horizontal scrolling

#### Scenario: Truck only after a real sign-in

- **WHEN** a sign-in succeeds with motion on
- **THEN** the truck transition runs once, hidden from assistive technology, without blocking the new page longer than its animation, and focus moves to the new page's heading when it ends; it does not run on a failed sign-in or with motion off

### Requirement: MR2-09 Existing screens in v2

Every existing screen (customer search, customer record, new order, my orders, order detail, not found, route error, under construction and `/design-system`, plus the screens merged before this change: contracts of F21 and customers at risk of F27) SHALL render with the v2 classes through the shared components, keeping its copy, fields, actions, states, accessible names and routes, and SHALL fit 390, 768 and 1280 px without horizontal page scrolling.

#### Scenario: Same content, v2 look

- **WHEN** an existing screen renders after the migration
- **THEN** its existing tests pass unchanged in what they verify, and it uses no v1-only radius, colour or shadow class that `DESIGN.md` v2 replaced

#### Scenario: Screens at three widths

- **WHEN** each existing screen opens at 390, 768 and 1280 px
- **THEN** it has no horizontal page scrolling and no axe violations
