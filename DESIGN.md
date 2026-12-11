---
version: 2.0
name: DistriLux — Midnight Radiance 2 (Charged)
description: Second edition of the DistriLux visual system, the standard since 2026-12-05. Keeps the approved Midnight Radiance palette and adds the glass surfaces, typography, shell and motion language validated in the CITi-styled interactive prototype (December 2026).
supersedes: DistriLux — Midnight Radiance (alpha), archived in docs/design/midnight-radiance-v1-legacy.md
colors:
  # --- approved v1 palette (unchanged) ---
  canvas: "#15072B"
  canvas-secondary: "#1D0B3B"
  surface: "#291256"
  surface-interactive: "#3A1C72"
  primary: "#FFD800"
  on-primary: "#15072B"
  primary-hover: "#FFEA66"
  primary-pressed: "#E5BE00"
  text: "#F8F5FF"
  text-secondary: "#C6B7DF"
  text-accent: "#BDA4F5"
  white: "#FFFFFF"
  divider: "#3A1C72"
  control-border: "#9276C5"
  focus: "#FFD800"
  progress-track: "#482980"
  overlay: "#0D041BCC"
  success: "#86EFAC"
  success-surface: "#193B30"
  error: "#FDA4AF"
  error-surface: "#482032"
  warning: "#FFD800"
  warning-surface: "#3C3021"
  info: "#93C5FD"
  info-surface: "#192D50"
  neutral: "#C6B7DF"
  neutral-surface: "#322541"
  # --- v2 additions ---
  canvas-deep: "#0D041B"
  violet-glow: "#925AFF"
  violet-deep: "#6E32D2"
  bar-muted: "#5B3D99"
  spark: "#FFF6C2"
  glass-top: "#3A1C7294" # surface-interactive @ 58 %
  glass-bottom: "#1D0B3B8F" # canvas-secondary @ 56 %
  glass-strong: "#291256F5" # surface @ 96 % (dialogs, toasts, menus)
  hairline: "#BDA4F524" # text-accent @ 14 %, decorative only
  primary-tint: "#FFD8001F" # primary @ 12 %, selected and hover fills
  primary-ring: "#FFD80024" # primary @ 14 %, focus halo on inputs
  role-seller: "#BDA4F5"
  role-manager: "#FFD800"
  role-finance: "#86EFAC"
  role-admin: "#FDA4AF"
gradients:
  glass: "linear-gradient(160deg, {colors.glass-top}, {colors.glass-bottom})"
  spotlight: "radial-gradient(300px circle at var(--mx) var(--my), rgba(255,216,0,.075), transparent 62%)"
  hero-kpi: "radial-gradient(120% 140% at 0% 0%, rgba(255,216,0,.14), transparent 60%)"
  energy-fill: "linear-gradient(90deg, #E5BE00, #FFD800, #FFEA66)"
  data-fill: "linear-gradient(90deg, #7C5CC4, #BDA4F5)"
  text-charged: "linear-gradient(90deg, #FFD800, #FFEA66, #BDA4F5, #FFD800)"
  brand-word: "linear-gradient(100deg, #FFF8D6 0%, #FFEA66 35%, #FFD800 60%, #BDA4F5 100%)"
  aurora: "radial-gradient(36% 32% at 16% 18%, rgba(146,90,255,.30), transparent 70%), radial-gradient(32% 38% at 86% 24%, rgba(255,216,0,.10), transparent 70%), radial-gradient(40% 36% at 60% 92%, rgba(110,50,210,.28), transparent 70%)"
typography:
  display:
    {
      fontFamily: Bricolage Grotesque,
      fontSize: 32px,
      fontWeight: 800,
      lineHeight: 38px,
      letterSpacing: -0.04em,
    }
  display-mobile:
    {
      fontFamily: Bricolage Grotesque,
      fontSize: 26px,
      fontWeight: 800,
      lineHeight: 32px,
      letterSpacing: -0.04em,
    }
  hero:
    {
      fontFamily: Bricolage Grotesque,
      fontSize: "clamp(38px, 5.4vw, 70px)",
      fontWeight: 300,
      lineHeight: 1.02,
      letterSpacing: -0.045em,
    }
  hero-strong: { fontFamily: Bricolage Grotesque, fontWeight: 800 }
  section-title:
    {
      fontFamily: Bricolage Grotesque,
      fontSize: 21px,
      fontWeight: 700,
      lineHeight: 28px,
      letterSpacing: -0.02em,
    }
  subtitle:
    {
      fontFamily: Bricolage Grotesque,
      fontSize: 16px,
      fontWeight: 700,
      lineHeight: 24px,
    }
  eyebrow:
    {
      fontFamily: Inter,
      fontSize: 11px,
      fontWeight: 700,
      lineHeight: 16px,
      letterSpacing: 0.14em,
      textTransform: uppercase,
    }
  kpi-value:
    {
      fontFamily: Inter,
      fontSize: 26px,
      fontWeight: 800,
      lineHeight: 32px,
      letterSpacing: -0.03em,
      fontFeature: '"tnum" 1',
    }
  financial-display:
    {
      fontFamily: Inter,
      fontSize: "clamp(26px, 3vw, 34px)",
      fontWeight: 800,
      lineHeight: 1.25,
      letterSpacing: -0.035em,
      fontFeature: '"tnum" 1',
    }
  body: { fontFamily: Inter, fontSize: 14px, fontWeight: 400, lineHeight: 22px }
  body-large:
    { fontFamily: Inter, fontSize: 16px, fontWeight: 400, lineHeight: 26px }
  label:
    { fontFamily: Inter, fontSize: 13px, fontWeight: 550, lineHeight: 20px }
  action:
    { fontFamily: Inter, fontSize: 14px, fontWeight: 600, lineHeight: 20px }
  caption:
    { fontFamily: Inter, fontSize: 12px, fontWeight: 400, lineHeight: 18px }
  chip: { fontFamily: Inter, fontSize: 12px, fontWeight: 650, lineHeight: 18px }
  financial-table:
    {
      fontFamily: Inter,
      fontSize: 14px,
      fontWeight: 400,
      lineHeight: 20px,
      fontFeature: '"tnum" 1',
    }
rounded:
  badge: 999px # v1: 4px. Chips and status tags are pills.
  trecho: 6px # inline source-text fragments, kbd hints
  control: 14px # v1: 8px. Inputs, selects, nav items, menu rows.
  button: 999px # v1: 8px. All buttons are pills.
  table: 20px
  card: 28px # v1: 12px. Glass cards, KPI tiles, drop zones.
  card-compact: 20px # mobile cards, records rendered as cards at 390 px
  dialog: 24px # v1: 16px. Dialogs, command palette, login card.
  menu: 20px
  device: 40px # phone frame in the prototype only
  pill: 999px
spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  xxxl: 64px
elevation:
  flat: none
  inset-highlight: "inset 0 1px 0 rgba(255,255,255,.06)"
  card: "inset 0 1px 0 rgba(255,255,255,.06), 0 24px 60px -32px rgba(5,0,15,.9)"
  floating: "0 30px 80px -20px #000, 0 0 70px -24px rgba(255,216,0,.4)"
  toast: "0 12px 40px rgba(5,0,15,.6), 0 0 40px -12px rgba(255,216,0,.5)"
  glow-primary-hover: "0 12px 30px -8px rgba(255,216,0,.6)"
  glow-nav-active: "0 0 28px -6px rgba(255,216,0,.45), inset 0 0 0 1px rgba(255,216,0,.45)"
  glow-value: "text-shadow 0 0 24px rgba(255,216,0,.35)"
blur:
  glass: 14px # with saturate(1.25)
  chrome: 18px # header bars, sidebar, login card, with saturate(1.3)
  overlay: 8px # behind dialogs and the command palette
easing:
  standard: cubic-bezier(.2, .8, .2, 1) # the one curve for UI motion
  out: ease-out # pointer-following and fades
  in-out-cubic: cubic-bezier(.65, 0, .35, 1) # signature transition (truck)
  linear: linear # spinners, shimmers, conic borders
motion:
  feedback: { duration: 150ms, timingFunction: ease-out }
  press: { duration: 200ms, timingFunction: "{easing.standard}" }
  hover: { duration: 250ms, timingFunction: "{easing.standard}" }
  tab: { duration: 250ms, timingFunction: ease-out }
  overlay: { duration: 200ms, timingFunction: ease }
  menu: { duration: 220ms, timingFunction: "{easing.standard}" }
  dialog: { duration: 300ms, timingFunction: "{easing.standard}" }
  toast: { duration: 350ms, timingFunction: "{easing.standard}" }
  progress: { duration: 350ms, timingFunction: "{easing.standard}" }
  enter: { duration: 650ms, timingFunction: "{easing.standard}" }
  enter-title: { duration: 1000ms, timingFunction: "{easing.standard}" }
  data-grow:
    { duration: 1100ms, timingFunction: "{easing.standard}", delay: 300ms }
  chart-bar: { duration: 900ms, timingFunction: "{easing.standard}" }
  stagger-step: { duration: 55ms }
  stagger-step-grid: { duration: 45ms, delay: 120ms }
  stagger-window: { duration: 1400ms }
  pulse: { duration: 2600ms, timingFunction: ease-out }
  signature-transition:
    { duration: 2100ms, timingFunction: "{easing.in-out-cubic}" }
  ambient-drift: { duration: 32s, timingFunction: ease-in-out }
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    height: 44px
    padding: "8px 16px"
  button-primary-hover:
    {
      backgroundColor: "{colors.primary-hover}",
      translateY: -2px,
      shadow: "{elevation.glow-primary-hover}",
    }
  button-primary-pressed:
    { backgroundColor: "{colors.primary-pressed}", scale: 0.96 }
  button-secondary:
    backgroundColor: "rgba(255,255,255,.04)"
    textColor: "{colors.text}"
    borderColor: "{colors.control-border}"
    rounded: "{rounded.button}"
    height: 44px
  button-secondary-hover:
    {
      backgroundColor: "{colors.primary-tint}",
      borderColor: "{colors.primary}",
      textColor: "{colors.primary}",
    }
  button-small:
    { height: 36px, padding: "6px 12px", typography: "{typography.label}" }
  button-link:
    {
      textColor: "{colors.text-accent}",
      hoverTextColor: "{colors.primary}",
      underlineOffset: 3px,
    }
  button-disabled:
    {
      backgroundColor: "{colors.neutral-surface}",
      textColor: "{colors.text-secondary}",
    }
  input:
    backgroundColor: "rgba(21,7,43,.65)"
    textColor: "{colors.text}"
    borderColor: "{colors.control-border}"
    rounded: "{rounded.control}"
    height: 44px
  input-focus:
    { borderColor: "{colors.primary}", ring: "0 0 0 4px {colors.primary-ring}" }
  input-error:
    { borderColor: "{colors.error}", backgroundColor: "{colors.error-surface}" }
  glass-card:
    background: "{gradients.spotlight}, {gradients.glass}"
    blur: "{blur.glass}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.card}"
    padding: "16px 18px"
    shadow: "{elevation.card}"
  glass-card-hover: { borderColor: "rgba(255,216,0,.35)" }
  kpi-tile:
    extends: glass-card
    valueTypography: "{typography.kpi-value}"
  kpi-tile-hero:
    background: "{gradients.hero-kpi}, {gradients.glass}"
    borderColor: "rgba(255,216,0,.38)"
    valueColor: "{colors.primary}"
    valueGlow: "{elevation.glow-value}"
  credit-box:
    extends: glass-card
    borderColor: "rgba(255,216,0,.3)"
    padding: 20px
    valueTypography: "{typography.financial-display}"
    valueColor: "{colors.primary}"
  progress-track:
    {
      backgroundColor: "rgba(255,255,255,.08)",
      rounded: "{rounded.pill}",
      height: 10px,
    }
  progress-fill-credit:
    {
      background: "{gradients.energy-fill}",
      glow: "0 0 14px rgba(255,216,0,.55)",
    }
  progress-fill-data: { background: "{gradients.data-fill}", height: 8px }
  chip:
    typography: "{typography.chip}"
    rounded: "{rounded.badge}"
    padding: "2px 9px"
  role-tag:
    typography: "{typography.caption}"
    rounded: "{rounded.badge}"
    border: "1px solid role color @ 45 %"
    background: "role color @ 10–12 %"
  status-strip:
    rounded: "{rounded.pill}"
    padding: "6px 12px"
    background: "rgba(134,239,172,.08)"
    borderColor: "rgba(134,239,172,.3)"
  banner:
    rounded: 16px
    padding: "12px 14px"
    border: "1px solid currentColor"
  table:
    backgroundColor: "rgba(29,11,59,.55)"
    headerBackground: "rgba(41,18,86,.85)"
    rounded: "{rounded.table}"
    rowHover: "{colors.primary-tint} @ 7 % with a 3px primary inset bar on the first cell"
  tabs:
    container: "rgba(255,255,255,.04) + hairline border, radius 18px, padding 4px"
    tab-active:
      {
        backgroundColor: "{colors.primary}",
        textColor: "{colors.on-primary}",
        rounded: "{rounded.control}",
      }
    tab-inactive:
      { textColor: "{colors.text-secondary}", hoverTextColor: "{colors.text}" }
  dialog:
    backgroundColor: "{colors.glass-strong}"
    borderColor: "rgba(255,216,0,.25)"
    rounded: "{rounded.dialog}"
    padding: 24px
    shadow: "{elevation.floating}"
    backdrop: "{colors.overlay} + blur {blur.overlay}"
  toast:
    backgroundColor: "{colors.glass-strong}"
    borderColor: "{colors.primary}"
    rounded: "{rounded.pill}"
    padding: "12px 18px"
    shadow: "{elevation.toast}"
    position: bottom-center, 24px
  command-palette:
    width: 560px
    rounded: 22px
    backgroundColor: "rgba(29,11,59,.96)"
    borderColor: "rgba(255,216,0,.3)"
    itemSelected: "{colors.primary-tint} @ 13 %, primary text"
  account-menu:
    width: 290px
    rounded: "{rounded.menu}"
    backgroundColor: "rgba(29,11,59,.97)"
    borderColor: "rgba(255,216,0,.25)"
  app-header:
    {
      height: 64px,
      background: "rgba(13,4,27,.72) + blur {blur.chrome}",
      borderBottom: "{colors.hairline}",
    }
  sidebar:
    width: 256px
    background: "rgba(29,11,59,.6) + blur {blur.chrome}"
    rounded: 24px
    floating: "12px from the viewport edge, sticky"
  nav-item:
    {
      height: 44px,
      rounded: "{rounded.control}",
      textColor: "{colors.text-secondary}",
      hoverShift: 4px,
    }
  nav-item-active:
    {
      backgroundColor: "{colors.primary-tint}",
      textColor: "{colors.primary}",
      shadow: "{elevation.glow-nav-active}",
    }
  timeline:
    {
      line: "2px rgba(146,118,197,.45)",
      dot: 12px,
      latestDot: "{colors.primary} with 12px glow",
    }
  mobile-nav:
    {
      background: "rgba(29,11,59,.85) + blur 12px",
      itemHeight: 48px,
      activeFill: "{colors.primary-tint} @ 10 %",
    }
  mobile-action-bar:
    {
      background: "rgba(41,18,86,.95) + blur 12px",
      borderTop: "rgba(255,216,0,.3)",
    }
  brand-lockup:
    {
      mark: "30px yellow tile, radius 10px",
      divider: "1px gradient",
      wordmark: "{gradients.brand-word}",
    }
---

# DistriLux — Midnight Radiance 2 (Charged)

**Status.** Approved. The visual standard of the portal and the manager app from 2026-12-05 onwards. Approved by Matheus (manager) on 2026-12-05, recorded in the review of pull request #13 and in [ADR 0003](docs/adr/0003-midnight-radiance-2.md). Written on 2026-12-04 from the interactive prototype "DistriLux · Portal de Pedidos" (CITi-styled refactor). The client (Sofia B.) has not reviewed it yet: record her review in the table at the end.

**Single source of truth.** This file is the only design system to follow. Every v1 rule still in force is written here. The v1 text is archived, unchanged, in [`docs/design/midnight-radiance-v1-legacy.md`](docs/design/midnight-radiance-v1-legacy.md) only as the record of the screens built before v2. Do not use it for new work; where it disagrees with this file, this file wins.

**Transition.** The screens up to F09 still render the v1 tokens and components. New and changed screens follow this document through the shared components, never through hand-coded values. The v2 tokens (glass, elevation, blur, easing, gradients), the Bricolage Grotesque font and the atmosphere layer reach the code only through their own task, with the paired mobile token PR described in [Cross-platform implementation](#cross-platform-implementation). Until then a screen keeps the v1 look of the shared components, and existing screens migrate in their own tasks, not as a side effect of unrelated work.

**What stays.** The full v1 colour palette, its semantic roles, the contrast table, the 4 px spacing scale, the status mapping, the pt-BR content rules, the state catalogue, the component behaviour contracts and every PRD/wireframe constraint. They are carried into the sections below. Midnight Radiance 2 changes how the interface is presented, not what it shows.

**What changes.** Six areas, each detailed below:

1. **Surfaces.** Flat purple panels become translucent glass cards with a hairline border and a soft cursor spotlight.
2. **Shape.** Corners get larger (cards 28 px, dialogs 24 px). Buttons and chips become pills.
3. **Type.** A display face, Bricolage Grotesque, is added for headings and the brand. Numbers move to Inter 800 with tabular figures.
4. **Shell.** A floating glass sidebar with role groups, a user card, a status strip and a brand lockup.
5. **Motion.** v1 had only five feedback durations. v2 has a full system: feedback, entrance choreography, data motion, pointer interactions, ambient atmosphere and two signature moments (the charged login and the delivery-truck transition).
6. **Atmosphere.** An aurora background, film grain and an interactive "electric constellation" canvas.

**Rules of v1 this edition replaces.** The alpha (legacy) "Elevation & Depth" rule ("do not add decorative gradients, glows, glass effects or heavy shadows by default") and the Don't "neon glows, decorative animation" are replaced by the **two-layer model** below. Every other v1 rule still applies.

## Concept

**Night switchboard.** A distribution panel at night: everything is dark, and only the energy lights up. Purple is the darkness, yellow is current. Yellow appears where something is live, selected, valuable or about to happen: the primary action, the selected route, the available credit, the newest event, a lightning strike.

DistriLux distributes **electrical materials, not electricity**. The imagery is therefore about the trade: cables, sparks, a delivery truck, a constellation of connected customers. It never suggests that DistriLux supplies power. An earlier "power grid" background was rejected for exactly this reason. Do not bring it back.

### The two-layer model

| Layer          | Purpose                            | Where                                                                                                 | Expressive budget                                                                                                                                                             |
| -------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Workspace**  | Lookup, reading, deciding, sending | Every content screen: tables, forms, records, queues, dashboards                                      | Calm. Glass surfaces, hover feedback, one entrance cascade per screen change, data that grows into place. No looping motion inside content, except status pulses.             |
| **Atmosphere** | Identity, delight, orientation     | Behind content (fixed, `pointer-events: none`, `z-index < 0`), login, screen transitions, brand marks | Charged. Aurora, constellation, rare lightning, the truck. Strongly reduced in the workspace: 42–60 % opacity of the login values and a 3–4× longer interval between strikes. |

Rules:

- Atmosphere never sits on top of content, never captures input and never carries information.
- The workspace must read correctly with the atmosphere switched off.
- **Seriousness budget.** The portal is used daily by sellers, finance and the manager. In the workspace there is at most **one lightning strike every 14–23 s**, with 4 sparks. On the login, one every 4.2–7.5 s, with 9 sparks. Never more.

## Colors

| Role                | Token                 | Value     | Usage                                               |
| ------------------- | --------------------- | --------- | --------------------------------------------------- |
| Main canvas         | `canvas`              | `#15072B` | Application background and header                   |
| Secondary canvas    | `canvas-secondary`    | `#1D0B3B` | Navigation, secondary sections                      |
| Surface             | `surface`             | `#291256` | Forms, tables, grouped content                      |
| Interactive surface | `surface-interactive` | `#3A1C72` | Secondary actions, selected or interactive surfaces |
| Primary accent      | `primary`             | `#FFD800` | One dominant action, focus and selected indicators  |
| Text on yellow      | `on-primary`          | `#15072B` | Labels and icons on yellow fills                    |
| Text                | `text`                | `#F8F5FF` | Main reading and routine amounts                    |
| Secondary text      | `text-secondary`      | `#C6B7DF` | Metadata, helper text and labels                    |
| Accent text         | `text-accent`         | `#BDA4F5` | Secondary icons, links and details                  |
| Control outline     | `control-border`      | `#9276C5` | Visible boundaries for controls                     |
| White               | `white`               | `#FFFFFF` | Limited high-contrast details                       |

Prefer purple over large white or yellow surfaces. Do not enforce arbitrary color coverage percentages. Reserve solid yellow for the highest-priority action within a task or region. Yellow financial emphasis is appropriate only when it improves scanning; routine amounts remain white. Distinguish warnings from brand emphasis with explicit labels, icons and context. Errors are rose/red, success green, sending/information blue, inactive/neutral lavender. Never communicate state through color alone.

The semantic colors above retain the proposed catalogue. Warning and brand share a hue intentionally but not a role. Warning banners use purple surfaces with yellow text/icon or the warning-surface token; avoid large pale-yellow cards. Do not apply yellow text on white. Use dark text on solid yellow buttons.

### v2 additions

| Token                        | Value                              | Usage                                                                  |
| ---------------------------- | ---------------------------------- | ---------------------------------------------------------------------- |
| `canvas-deep`                | `#0D041B`                          | Header bar backdrop (72 % alpha), the overlay base                     |
| `violet-glow`                | `#925AFF`                          | Aurora blobs, the outer halo of bolts and arcs, login art. Never text. |
| `violet-deep`                | `#6E32D2`                          | Lower aurora blob                                                      |
| `bar-muted`                  | `#5B3D99`                          | Non-selected chart bars                                                |
| `spark`                      | `#FFF6C2`                          | Bolt cores, the transition seam, the truck headlight. Never text.      |
| `glass-top` / `glass-bottom` | `#3A1C72` @ 58 %, `#1D0B3B` @ 56 % | The 160° glass gradient                                                |
| `glass-strong`               | `#291256` @ 96 %                   | Dialogs, toasts and menus: anything floating over content              |
| `hairline`                   | `#BDA4F5` @ 14 %                   | Decorative borders and dividers only (1.3:1, see below)                |
| `primary-tint`               | `#FFD800` @ 12 %                   | Selected nav item, hover fill on secondary buttons, palette selection  |
| `primary-ring`               | `#FFD800` @ 14 %                   | 4 px focus halo around focused inputs (in addition to the border)      |
| `role-*`                     | lavender / yellow / green / rose   | Avatars and role tags: seller, manager, finance, admin                 |

Role colours are **identity, not status**. Always pair them with the role name ("Vendedor", "Gerente comercial", "Financeiro", "Administrador (TI)"), and never reuse them to signal state.

### Contrast and focus

The following sRGB contrast ratios were calculated from the hex tokens using WCAG relative luminance (rounded to two decimals):

| Foreground / background              |   Ratio | Interpretation                                 |
| ------------------------------------ | ------: | ---------------------------------------------- |
| Primary / canvas                     | 13.74:1 | Normal text passes AA                          |
| Primary / surface                    | 11.46:1 | Normal text passes AA                          |
| Text / surface                       | 14.82:1 | Normal text passes AA                          |
| Secondary text / interactive surface |  7.07:1 | Normal text passes AA                          |
| Control border / surface             |  4.27:1 | Non-text boundary passes 3:1                   |
| Control border / interactive surface |  3.54:1 | Non-text boundary passes 3:1                   |
| Accent text / interactive surface    |  6.16:1 | Normal text passes AA                          |
| Success / success surface            |  8.75:1 | Normal text passes AA                          |
| Error / error surface                |  7.27:1 | Normal text passes AA                          |
| Info / info surface                  |  7.60:1 | Normal text passes AA                          |
| Neutral / neutral surface            |  7.61:1 | Normal text passes AA                          |
| Warning / warning surface            |  9.21:1 | Normal text passes AA                          |
| Progress fill / progress track       |  7.92:1 | Non-text indicator passes 3:1                  |
| Interactive surface / surface        |  1.21:1 | Insufficient as sole required control boundary |
| Surface / canvas                     |  1.20:1 | Decorative separation only                     |
| Primary / white                      |  1.39:1 | Do not use for text or required indicators     |

Maintain at least 4.5:1 for normal text, 3:1 for large text and 3:1 for applicable non-text controls/indicators. Low-contrast decorative dividers are not a substitute for control boundaries. Give interactive cards, inputs and secondary buttons a visible `control-border` when their boundaries are necessary. Use a 2 px visible focus outline with 2 px offset (or equivalent native focus treatment); on yellow fills use a dark inner gap so the outline remains distinct. Verify actual backgrounds, states and adjacent colors. Contrast calculations alone do not establish WCAG 2.2 AA conformance.

### Contrast on glass

Measured with WCAG relative luminance, compositing the alpha tokens over `canvas`. The worst case adds the brightest aurora blob (violet @ 30 %) and the full cursor spotlight (yellow @ 9 %) behind a card.

| Foreground       | Glass top `#2A1354` | Glass bottom `#190934` | Worst case `#4C2E65` |
| ---------------- | ------------------: | ---------------------: | -------------------: |
| `text`           |             14.73:1 |                17.22:1 |              10.31:1 |
| `text-secondary` |              8.49:1 |                 9.93:1 |               5.94:1 |
| `text-accent`    |              7.40:1 |                 8.65:1 |               5.18:1 |
| `primary`        |             11.39:1 |                13.31:1 |               7.97:1 |
| `success`        |             11.30:1 |                13.21:1 |               7.91:1 |
| `error`          |              8.39:1 |                 9.81:1 |               5.87:1 |

Every text token keeps AA for normal text, even in the worst case. Other pairs:

- **Fine:** primary on the active nav item, 10.28:1. Toast text, 14.99:1.
- **Decorative only:** `hairline` against glass, 1.30:1. It can never be the only boundary of a control.
- **Must fix:** in the prototype, the input border (`control-border` @ 45 %) measures **1.95:1**. That fails the 3:1 non-text rule. **Inputs use `control-border` at full opacity** (4.27:1 on surface). The prototype must be corrected before it is used as an implementation reference.

These are calculations, not a conformance claim. Verify the real rendered pixels, including blur and moving backgrounds, before claiming AA.

## Typography

| Role                                      | Family                                              | Notes                                                                                                |
| ----------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Display (h1), section titles, brand, hero | **Bricolage Grotesque** 700–800, tracking −0.04 em  | New. Gives the CITi-like editorial voice. Falls back to Manrope, then the system sans.               |
| Hero sentence (login only)                | Bricolage 300 for the setup, **800** for the payoff | e.g. "Do pedido ao ERP, **sem retrabalho**". The payoff can carry `text-charged` with a 6 s shimmer. |
| Eyebrow                                   | Inter 700, 11 px, +0.14 em, uppercase, `primary`    | Kicker above a hero or section. Use sparingly, at most once per view.                                |
| KPI and financial values                  | **Inter 800**, tabular figures, −0.03 em            | v1 used Manrope. Inter's tabular figures align better in tiles and tables.                           |
| Body, labels, controls, tables            | Inter 400–650                                       | Body text is 14 px in the dense portal. Use 16 px for longer reading (login copy, documents).        |

- Manrope stays loaded as the first fallback and for any surface that has not migrated yet.
- The 12 px caption is for secondary information only; never use it for critical instructions or essential financial values. Avoid excessive all-caps and very light weights on dark backgrounds.
- Web: prefer scalable `rem` equivalents and system sans-serif fallbacks. Mobile: translate token sizes to logical units and respect native font scaling. Do not fix text containers so that larger fonts clip.
- Use tabular numerals for comparable financial values and right-align numeric table columns. Keep currency signs and amounts together when possible, but permit graceful reflow for long values.
- **Font loading:**
  - Inter and Manrope are self-hosted.
  - The prototype loads Bricolage Grotesque from Google Fonts. Production must self-host it (OFL licence) and preload the 300, 700 and 800 weights. Record the font-licence check in the ADR.
  - Mobile loads it through `expo-font`. Adding the font is an asset change and needs approval.
- `text-wrap: balance` on h1. Never put gradient text on body copy, numbers or anything a user must read quickly.

## Layout and shell

**Wide web**

- **Header bar:** 64 px, sticky, `canvas-deep` @ 72 % + chrome blur, hairline bottom border.
- **Floating sidebar:** 256 px wide, inset 12 px from the edges, radius 24 px, glass, sticky under the header. Its content, top to bottom:
  1. the brand lockup;
  2. the group label: the role name, in uppercase eyebrow style at 55 % opacity;
  3. the nav items: 44 px, radius 14 px, Lucide icon in `text-accent`;
  4. a divider, then "Sair";
  5. the **user card** pinned at the bottom: avatar, name, role, sync note.
- **Content column:** maximum 1180 px. It opens with a **status strip** on the left (a green pill, "Sincronizado com o ERP em …", or a yellow pill when stale) and the **account menu** on the right.

**Brand lockup**

The parts, in order:

1. a 30 px yellow tile with the lightning mark, radius 10 px, pulse halo;
2. "DistriLux" in Bricolage 800;
3. a 1 px vertical divider with a yellow fade;
4. the area word ("Portal") in `brand-word` gradient with a 9 s shimmer;
5. a 5 px yellow dot at the top right that breathes on a 2.6 s cycle.

This is a typographic lockup around the existing mark: do not redraw the logo.

**Responsive**

- Use the 4 px spacing scale from the tokens. Prefer 16 px internal spacing, 24 px between related groups and 32 px between major sections.
- At 390 CSS px, render tabular records as labelled cards without dropping fields, statuses or actions. No horizontal page scrolling. The web table-to-card breakpoint is 768 px (1024 px for column sets too wide for a tablet, 1280 px for those too wide for 1024 px beside the portal menu). Do not force a CSS breakpoint into native components: use the available width.
- Mobile: 16 px horizontal margins, safe areas, at least 48 logical px for main touch targets; web controls start at 44 px. Sticky actions must not obscure content, navigation, keyboard or focused elements.
- Preserve every wireframe field, action and state; long legal names, codes and amounts wrap or reflow without loss.
- At 390 px, records become glass cards (radius 20 px), with a `data-l` label column at 40 % width.
- The sidebar becomes a select or bottom navigation. The hero column of the login is hidden.
- The mobile action bar is `glass-strong` with a yellow hairline on top.
- At 1000 px and below, the sidebar shrinks to 200 px and the KPI grid drops to 2 columns. At 720 px and below, everything stacks.

**Prototype-only chrome.** The "Central de telas" bar (screen index, "Ver como" user switcher, Portal/App, Desktop/Celular, ERP on/off, send behaviour, Visual menu, US/RN annotations, Ctrl K) exists only in the prototype. It is not part of the product shell. Its pill-group styling may still serve as the pattern for segmented controls.

## Elevation and depth

Depth now comes from **translucency + blur + light**, not only from the purple sequence.

| Level         | Recipe                                                                               | Used by                                                  |
| ------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| 0 — Canvas    | `canvas` + aurora + grain (7 %, overlay blend) + ambient canvas                      | Page background                                          |
| 1 — Chrome    | `canvas-deep`/`canvas-secondary` @ 60–72 %, blur 18 px saturate 1.3, hairline        | Header, sidebar, mobile nav                              |
| 2 — Glass     | `spotlight` + `glass` gradient, blur 14 px saturate 1.25, hairline, `elevation.card` | Cards, KPI tiles, credit box, sample cards, record cards |
| 3 — Floating  | `glass-strong`, yellow 25–30 % border, `elevation.floating`                          | Dialogs, account menu, command palette                   |
| 4 — Transient | `glass-strong`, solid yellow border, `elevation.toast`                               | Toasts                                                   |

**Light rules:**

- **Glow is yellow, and only on live things:** the primary button on hover, the active nav item, the hero KPI value, the credit value and fill, the latest timeline dot, the selected chart bar, focus.
- **Violet glow is atmosphere only.**
- Never glow on body text, tables, errors or warnings.
- At most **one hero glow per region**. The hero KPI is the only tile with a yellow border.
- **No backdrop-filter support** (older browsers, React Native without a blur library): fall back to the solid token behind each alpha (`surface` for glass, `canvas-secondary` for chrome). The layout must not change.

## Shapes

| Element                                                      | Radius                         |
| ------------------------------------------------------------ | ------------------------------ |
| Chips, status tags, role tags, buttons, toasts, status strip | pill                           |
| Inputs, selects, nav items, menu rows, inner tab buttons     | 14 px                          |
| Banners                                                      | 16 px                          |
| Tables, mobile cards, menus                                  | 20 px                          |
| Login card, dialogs                                          | 24 px (command palette: 22 px) |
| Glass cards, KPI tiles, drop zones, document viewer          | 28 px                          |
| Source-text fragments (`trecho`), kbd hints, annotation tags | 6 px                           |

**Icons.** Lucide, stroke 1.8, 16 / 18 / 20 / 22 px. Navigation icons sit in `text-accent` and turn `primary` when selected. Icons scale to 1.12 on hover; screen-index icons also rotate −6°. Still no decorative icon tiles, except the brand mark.

## Motion

### Principles

1. **Motion explains state.** It shows where something came from, what changed, or where to look. If removing an animation loses no meaning, it belongs to the atmosphere layer and must obey its budget.
2. **One curve.** UI motion uses `easing.standard` = `cubic-bezier(.2,.8,.2,1)`: fast out, long gentle settle. Pointer-following motion uses `ease-out`. Only the signature transition uses `in-out-cubic`.
3. **Animate only `transform`, `opacity`, `filter`, `clip-path` and `box-shadow`.** Never width, height, top or left on layout elements. The one exception is progress-bar fills: they use `scaleX` from the left.
4. **Never fake success.** Nothing celebrates before the server confirms.
5. **Numbers appear final.** No count-up on KPIs, money or totals. This was tested and rejected: values must be readable at once.
6. **Entrances play once per screen change**, not on every re-render. The cascade is keyed to the route and state, not to DOM mutations.

### 1 — Feedback micro-interactions (workspace)

| Name                 | Trigger                                       | Spec                                                                                             | Duration / easing |
| -------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------- |
| Button lift          | Hover, primary                                | `translateY(-2px)` + `glow-primary-hover`, fill → `primary-hover`                                | 200 ms, standard  |
| Button tint          | Hover, secondary                              | Fill `primary-tint`, border and text `primary`                                                   | 200 ms            |
| Press                | `:active`                                     | `scale(.96)`, primary fill → `primary-pressed`                                                   | 200 ms, standard  |
| Magnetic pull        | Pointer over an enabled button                | Translate toward the pointer, max **8 px X / 6 px Y**. Off in the header bar and the login form. | 150 ms, ease-out  |
| Nav slide            | Hover, nav item                               | `translateX(4px)`, icon `scale(1.12)`, faint white fill                                          | 250 ms, standard  |
| Row highlight        | Hover, clickable row                          | Yellow tint @ 7 % + 3 px yellow inset bar on the first cell                                      | 200 ms            |
| Card hover           | Glass card / sample card                      | Border → yellow @ 35 %. Sample and index cards also lift `-3px`.                                 | 300 ms, standard  |
| 3D tilt              | Pointer over a KPI tile, sample or index card | `perspective(700px) rotateY(x·9°) rotateX(−y·9°) translateY(-3px)`, x and y in −0.5…0.5          | 120 ms, ease-out  |
| Cursor spotlight     | Pointer over glass                            | 300 px radial yellow @ 7.5 % following `--mx/--my`, updated in `requestAnimationFrame`           | Immediate         |
| Input focus          | Focus                                         | Border → `primary` + 4 px `primary-ring` halo (keep the 2 px focus outline for keyboard)         | 200 ms / 300 ms   |
| Chevron flip         | Menu or details open                          | Rotate 180°                                                                                      | 250 ms, standard  |
| Drop-zone lift       | Hover / drag-over                             | Border `primary`, yellow tint 5 %, `translateY(-2px)`                                            | 300 ms            |
| Tab switch           | Select                                        | Active tab fills `primary` with `on-primary` text                                                | 250 ms            |
| Flash                | A value was just updated in place             | Yellow ring expanding 0 → 14 px and fading                                                       | 900 ms, standard  |
| Call to action pulse | The single next action of a step (optional)   | Yellow ring 0 → 14 px, repeating                                                                 | 2.4 s loop        |

### 2 — Overlays

| Name                               | Spec                                                                                | Duration                                             |
| ---------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Backdrop                           | Opacity 0 → 1, `overlay` + 8 px blur                                                | 200 ms, ease                                         |
| Dialog / palette / menu in (`kin`) | From `opacity 0, translateY(-12px) scale(.97)`                                      | Dialog 300 ms, palette 280 ms, menu 220 ms, standard |
| Toast in (`tin`)                   | From `opacity 0, translate(-50%, 16px) scale(.96)`                                  | 350 ms, standard                                     |
| Exit                               | Remove instantly, or reverse at 60 % of the duration. Restore focus to the trigger. | ≤ 200 ms                                             |

### 3 — Entrance choreography (once per screen change)

| Name               | Applies to                                                                                                           | Spec                                                                                         | Timing                                             |
| ------------------ | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Title wipe (`hdr`) | Page h1                                                                                                              | `clip-path: inset(0 100% 0 0)` → `inset(0 -10% 0 0)`, `translateX(-18px)` → 0, opacity 0 → 1 | 1000 ms, standard                                  |
| Rise (`rise`)      | Direct children of the content column                                                                                | From `opacity 0, translateY(20px) scale(.985), blur(7px)`                                    | 650 ms, delay `i × 55 ms`, i capped at 12          |
| Grid rise          | KPI tiles, grids, sample cards, table rows, two-column boxes                                                         | Same as rise                                                                                 | 600 ms, delay `120 ms + j × 45 ms`, j capped at 14 |
| Pop (`pop`)        | Login card, phone frame                                                                                              | From `opacity 0, translateY(36px) scale(.95), blur(10px)`                                    | 900–1000 ms, standard                              |
| Window             | The `.stg` class is added on the route/state change and removed after **1400 ms**, so later re-renders do not replay | —                                                                                            | —                                                  |

The longest cascade must finish within about 1.3 s. Content is readable and clickable at any moment of the cascade: no input is blocked.

### 4 — Data motion

| Name                 | Spec                                                          | Timing                          |
| -------------------- | ------------------------------------------------------------- | ------------------------------- |
| Bar grow (`grow`)    | Credit and horizontal bars `scaleX(0 → 1)` from the left      | 1100 ms, delay 300 ms, standard |
| Chart bars (`barup`) | Monthly revenue bars `scaleY(0 → 1)` from the bottom          | 900 ms, delay `j × 28 ms`       |
| Progress change      | Width change of an existing bar                               | 350 ms, standard                |
| Selected bar         | Yellow fill + yellow drop-shadow. Hover turns the bar `text`. | 200 ms                          |

The bar shows the real ratio. Clamp it only visually, and always print the real over-limit amount next to it.

### 5 — Status loops (the only loops allowed inside content)

| Name                                          | Spec                                                     | Loop                       |
| --------------------------------------------- | -------------------------------------------------------- | -------------------------- |
| Sync dot (`dp`)                               | Green 8 px dot with a halo expanding to 7 px and fading  | 2.4 s                      |
| Stale/warning dot (`dw`)                      | Same, in yellow                                          | 1.4 s (faster = attention) |
| Spinner (`sp`)                                | 12 px ring, open top, rotating                           | 0.8 s linear               |
| Brand pulse (`pl`)                            | Halo 0 → 12 px around the brand tile and the eyebrow dot | 2.6 s                      |
| Brand shimmer (`brs`) / breathing dot (`brp`) | Gradient position 0 → 100 % / dot opacity .35 + scale .6 | 9 s / 2.6 s                |

Each loop always comes with text ("Sincronizado…", "Enviando…"). The loop is never the only signal.

### 6 — Ambient atmosphere (fixed, behind content)

**Aurora (`drift`).** Four radial blobs (violet, yellow @ 10 %, deep violet, lavender @ 8 %) on an element 150 % the size of the viewport. It drifts to `translate(-5%, 4%) rotate(7deg) scale(1.1)` on a 32 s alternate loop.

**Grain.** A static SVG `feTurbulence` noise layer at 7 % opacity with the overlay blend. It is not animated.

**Cursor glow.** A 560 px radial (yellow 7 %, violet 5 %) that follows the pointer. It is hidden on touch devices (`hover: none`) and when motion is off.

**Electric constellation (default ambient, canvas).**

- **Particles.** 18–44 on the login, 18–30 in the workspace, one per 24 000 / 38 000 px² of viewport.
  - Each has a radius of 1.5–4.4 px and a speed of 0.015–0.04 px per frame, with damping 0.985.
  - Edges bounce.
- **Links.** Lavender lines between particles closer than 175 px (login) or 140 px (app), at 22 % maximum opacity.
- **Pointer field.** Radius 230 px (login) or 180 px (app). Particles inside it:
  - are gently repelled (force 0.016);
  - brighten to yellow, with a halo of 2.2–3.6× the radius;
  - turn their links into **jagged sparks**, which flicker every frame.
- **Arcs.** Short arcs jump from the pointer to the particles within 78 % of the radius. They are redrawn every 60 ms so they crackle. Each arc has three strokes: a violet 5 px halo, a yellow 2.4 px body and a white 1 px core.
- **Workspace intensity.** Everything is drawn at **55 %** of the login values.

**Lightning.**

- **Path.** Midpoint displacement: 6 subdivisions, roughness 0.22, decay 0.55. Each segment has an 18 % chance of a branch, at 0.35–0.95 rad from the main path and 12–37 % of its length.
- **Life.** 420–680 ms. At full strength for the first 12 %, then flickering out.
- **Strokes.** Violet 12 px @ 10 %, yellow 5 px @ 32 %, spark-white 1.6 px @ 95 %.
- **Login flash.** On the login only, a 2 % yellow screen flash at the moment of impact.
- **Rate.** One strike every 4.2–7.5 s on the login (9 sparks) and every 14–23 s in the workspace (4 sparks, 42 % strength).
- **On click.** Clicking empty background (never a control, card, table, form or menu) sends a strike to that point.

**Ambient sparks.** 14 tiny yellow points rising slowly, twinkling at 25–60 % opacity.

**Alternative ambient: circuit board.** Available in the prototype's Visual menu, not the default. PCB-style traces on a 40 px grid (8 directions, vias). They light up near the pointer and send pulses along the trace. Keep it as a named alternative, and only one ambient mode at a time.

**Rejected or removed. Do not reintroduce:**

- the power-grid background (it suggests electricity supply);
- the pointer-chasing arc;
- expanding concentric rings on the login;
- a moving or tilting login card (it stays still);
- count-up numbers.

### 7 — Signature moments

**Charged login**

- **Layout.** Two columns at ≥ 900 px.
  - **Left, the hero column:**
    - the eyebrow with a pulsing dot;
    - a hero sentence with a **typewriter** payoff: words cycle "sem retrabalho", "com crédito checado", "em segundos", "sem planilha", at 110 ms per character, with an 8-step hold and a blinking caret (1 s steps);
    - a short paragraph;
    - stat pills (glass, pill-shaped, yellow icon).
  - **Right, the login card:** `glass-strong`-like glass, radius 24 px, chrome blur, yellow spotlight. It has a **rotating conic border**: a 1 px ring masked from a `conic-gradient(from var(--a), transparent 0 62%, #FFD800, #BDA4F5, transparent)`, with `--a` animated 0 → 360° every 5 s (CSS `@property`).
- **The card is static.** No tilt and no parallax on the card: it is the form people type in.
- **Hero art.** Behind the hero, conic rays plus yellow and violet glows inside a radial mask, slowly zooming to `scale(1.12)` on a 26 s alternate loop.
- **Parallax.** The hero column follows the pointer by at most 12 px X / 8 px Y. That is the only parallax.
- **Error.** A wrong password triggers a short horizontal shake of the card (450 ms, ±8 px) plus the error text. The shake never replaces the text.

**Delivery-truck transition (login → workspace)**

- **What happens.** After a successful sign-in on the web portal, the new screen renders underneath. A snapshot of the old screen is laid on top. The DistriLux truck, an SVG with the brand mark and "MATERIAIS ELÉTRICOS", drives from left to right.
- **The reveal.** The old screen is clipped away behind the truck (`clip-path: inset(0 0 0 x)`), so the truck "delivers" the new screen. A flickering spark-white **seam** (3 px, yellow and violet glow, 90 ms step flicker) marks the edge.
- **Truck motion.**
  - **Duration:** **2100 ms** with `in-out-cubic`.
  - **Size:** truck width `min(420px, 60vw)`.
  - **Movement:** it bobs ±1.4 px. The wheels spin at 0.28 s per turn.
  - **Trail:** speed lines trail it, and sparks fly from the rear wheels.
- **Rules:**
  - It runs only after a real successful sign-in, never on failure.
  - It runs once per sign-in.
  - It is `aria-hidden`. Focus moves to the new page's h1 when it finishes.
  - It does not block input to the new screen for longer than the animation.
- **Mobile app.** The manager app does not use it: it uses the native navigation transition.

### Motion control and reduced motion

- **Production default.** Honour `prefers-reduced-motion: reduce`. When it is set:
  - all entrance, ambient, parallax, tilt, magnetic, typewriter (show the first word statically), conic-border and truck motion is **off**;
  - colour and state feedback (hover tint, focus ring, selected states, instant toasts) stays on;
  - status loops become static dots with their text.
- **In-app switch.** A "Movimento" switch lets the user turn motion on or off regardless of the OS. Store it locally, and apply it with the `html.rm` class, which sets all animation and transition durations to 0 and hides the canvas and cursor glow.
- **Prototype behaviour.** The demo starts with motion **on even when the OS asks for reduced motion**, because it is shown on presentation machines where Windows had reduced motion enabled. This is a demo decision. **Open decision for the squad:** keep the OS preference as the default in the product (recommended: it is common accessibility practice) or ship "always on" with the in-app switch.

### Performance budget

- **Canvas.** Device pixel ratio capped at 2. `requestAnimationFrame` only. Pause when `document.hidden`. Rebuild the particles on resize. No more than 44 particles.
- **Pointer listeners** are `passive`. The spotlight writes CSS variables inside `requestAnimationFrame`.
- `will-change` only on elements that move continuously: cursor glow, truck, tilting tiles.
- The truck transition clones the DOM once and removes it at the end.
- Target 60 fps on a mid-range laptop. If the frame budget is exceeded, drop the ambient layer first, then the tilt.
- **Mobile (React Native):** no canvas ambient. Use opacity and transform entrances only, with the native driver. Blur needs an approved library, otherwise use the solid fallback.

## Voice and content

Product-facing copy is Brazilian Portuguese (pt-BR). Code, identifiers and repository documentation remain English. Prefer concise, specific language: say what happened, what it means and what the user can do. Avoid marketing slogans inside routine workflow screens.

Display monetary values in BRL with two decimal places (`R$ 35.000,00`). Accept integer cents from the data contract and format only for display (for example, 3500000 cents → R$ 35.000,00). Do not introduce floating-point storage or credit business rules. A missing amount is not zero: show an explicit unavailable state. Use pt-BR dates (dd/MM/yyyy) where appropriate; do not invent timestamps, update status or silently change date semantics.

Distinguish empty data, no search results, loading and failure. Example empty result: “Nenhum cliente encontrado.” Example error: “Não foi possível carregar os clientes. Tente novamente.” Provide a retry action only when supported by the workflow. Do not expose technical traces, secrets or personal data in error messages. Examples are illustrative, not claims about the live product.

v2 additions:

- **Login hero.** One confident sentence plus a rotating payoff about the outcome for sellers: no retyping, credit checked, speed, no spreadsheets. No slogans inside workflow screens.
- **Status strip.** Always shows the real last sync time, as "Sincronizado com o ERP em dd/MM/yyyy HH:mm". When stale, use the yellow variant with the time. Never "agora" unless it is true.
- **Decision tags** (prototype review aid). A green "✓ Decidido: …" chip marks behaviour defined by the client. Example: Sofia B.'s answers of 2026-12-02 to PRD §12.4 (rolls rounded up, single approver, no expiry for barred orders, 30-day notice, sales = invoiced titles, grouping by state, 90-day churn, call within the same working week). It is a review annotation, not a product component.

## States

Keep loading, empty, request error, offline and access denied visually distinct. Use a descriptive title or label with text and a semantic cue. Preserve accessible names and announcements where appropriate. Show recovery actions only when supplied by an approved flow.

- **Offline.** Show an explicit no-connection message such as “Sem conexão”. Use a persistent neutral or warning presentation with a readable label. For the manager app (US-016), retain the last loaded numbers and show their fetch time when those values are supplied. An unavailable snapshot is distinct from zero or a successful refresh. Fixtures represent each state in F04.
- **Permission denied.** Use an explicit access message such as “Você não tem acesso a esta página” when appropriate for the portal. In the manager context, explain that access is limited to management when the supplied state indicates that restriction. Suppress protected content and restricted actions for the denied presentation. The caller supplies authorization state.
- **Loading, empty and error.** Keep labels meaningful and preserve relevant context. Provide a retry action only when supported, and avoid displaying invented timestamps or data.

## Components

Each component has a behaviour contract and a v2 visual contract. Both apply. Contracts are reusable on web and mobile with shared semantic tokens; APIs may differ by platform, behaviour and meaning do not.

### Behaviour contracts

| Component             | Visual and behavioral contract                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                | Solid yellow for primary, purple for secondary (outline if needed), text/outline for tertiary. Support default, hover where available, pressed, focus, disabled and loading. Preserve accessible name and prevent duplicate actions during pending submission when applicable. A repeated action in a list names its item for assistive technology (`ariaLabel`, e.g. "Remover P0101").                                                                                                                                                                                                                                                   |
| Input                 | Persistent visible label, purple surface, control-border, yellow focus, explicit helper/error text and semantic error outline. Placeholder is not a label. Support disabled and read-only where needed. A field repeated per line may add hidden label detail (`labelDetail`, e.g. "Quantidade" read as "Quantidade de P0101"); numeric fields use `inputMode="numeric"`; `maxLength` mirrors an API limit (the product search, 100).                                                                                                                                                                                                     |
| Textarea              | Multi-line Input for free text such as a note: same label, styling, helper and error contract. With a limit it shows a `N/limit` counter tied to the field and does not cut the text: the error explains the limit instead (the contact note, 500).                                                                                                                                                                                                                                                                                                                                                                                       |
| Select                | Native select with the Input styling and a persistent visible label, at least 44 px tall; the first option names the unfiltered choice (for example "Todos").                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Card                  | Group related content on a purple surface. Noninteractive by default; interactive variant exposes role, focus, visible boundary and action.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Responsive table/list | Semantic table on web with headers, numeric alignment, status and actions. At 390 px, labeled cards retain the same data and action availability. Avoid relying solely on row color or hover. On web, `DataTable` renders the table from 768 px, from 1024 px for column sets too wide for a tablet, or from 1280 px for column sets too wide for 1024 px beside the portal menu (caption read by screen readers), and the labelled cards below it, with the row action in both. A row that opens a record is clickable on its whole area through its own single link (stretched over the row), never through a click handler on the row. |
| Status badge          | Compact label and optional meaningful icon; map explicit domain states using the table below. Do not infer a new status from the visual design.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Alert/banner          | Attention, error and neutral variants; success may be used for feedback. Use a 3 px semantic accent, icon, clear title and useful description. Persistent critical messages remain visible.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Modal/dialog          | Clear title, description, cancel/confirm actions where applicable, sensible initial focus. On web trap focus and restore it after close; support Escape when appropriate. Native equivalent supports screen reader and system back behavior.                                                                                                                                                                                                                                                                                                                                                                                              |
| Toast                 | Brief nonblocking feedback; success/error semantics, accessible announcements and dismissal. Critical or actionable errors must not exist only in a transient toast.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Tabs                  | Selected item with text and underline/marker, not color alone. Use proper tab semantics, focus and keyboard interaction on web; provide accessible selection on mobile.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Loading               | Labeled spinner or skeleton matching content geometry; do not fabricate loaded values. Distinguish loading from empty and failure.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Credit/value box      | Credit label, formatted amount, visible percentage and limit label, yellow progress fill on purple track. Receive data as props; clamp visual bar only for rendering and never hide an actual over-limit value. For missing data show unavailable; do not calculate policy.                                                                                                                                                                                                                                                                                                                                                               |
| Status timeline       | Chronological or reverse chronological according to approved wireframe, with explicit labels and timestamps. Never invent events or communicate state only through the dot color. On web, `StatusTimeline` is a labelled ordered list; each entry shows its title, timestamp, "por {who}", and the note.                                                                                                                                                                                                                                                                                                                                  |
| Mobile action bar     | Total and one principal action, with safe area and adequate target size; fixed/sticky only where specified. Reserve content padding and avoid covering focus or keyboard. Fixed (`fixed`) only on the new order screen below 1024 px, as the "Resumo do pedido" region with the available limit, the order total, the available after the order, and the usage bar.                                                                                                                                                                                                                                                                       |
| Header and navigation | Shared identity and selected state, accessible labels, mobile menu and desktop sidebar. Only approved routes and permissions; no new business logic.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Empty/error states    | Explain the state and next action when applicable. Avoid excessive illustration; keep navigation and relevant filters usable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

### Visual contracts (v2)

Where a visual contract below changes the look given above (for example pill buttons or a segmented tab bar), the v2 visual contract wins; the behaviour above still applies.

| Component                      | v2 contract                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                         | Pill, 44 px (36 px small). Primary: solid yellow, lifts and glows on hover, presses to 0.96. Secondary: translucent white @ 4 % with a visible `control-border` (not only the hairline), turning yellow on hover. Link: lavender underline, turning yellow. Magnetic pull ≤ 8 px. Loading: spinner + verb ("Enviando…"), disabled against double submit. |
| Input / select / textarea      | 44 px, radius 14 px, translucent canvas fill, **full-opacity `control-border`**, yellow border + 4 px halo on focus. Error: rose border + error surface + text.                                                                                                                                                                                          |
| Glass card                     | Spotlight + glass gradient + blur + hairline + card shadow, radius 28 px. Interactive variant: yellow border on hover, lift, and tilt for tiles. Non-interactive cards neither lift nor tilt.                                                                                                                                                            |
| KPI tile                       | Glass card. Label in caption secondary, value in `kpi-value`, delta below. **Hero tile** (one per row at most): yellow border, yellow value with glow, radial yellow wash in the corner.                                                                                                                                                                 |
| Credit box                     | Glass, yellow 30 % border, `financial-display` value in yellow with glow, 10 px track with the `energy-fill` gradient and glow.                                                                                                                                                                                                                          |
| Chip / status badge            | Pill, 12 px, weight 650, semantic surface + text from the domain status mapping below. `Aguardando financeiro` is added for orders; the prototype's `Cancelado` has no order status in the API, so it is not shown.                                                                                                                                      |
| Role tag + avatar              | Avatar circle filled with the role colour and `canvas` initials. Pill tag with the role colour @ 45 % border, 10–12 % fill and the role name.                                                                                                                                                                                                            |
| Banner                         | Radius 16 px, 1 px currentColor border, semantic surface. Neutral variant: neutral surface @ 70 % + hairline.                                                                                                                                                                                                                                            |
| Table                          | Radius 20 px wrapper, translucent body, header `surface` @ 85 % with a lavender 40 % bottom rule, row hover tint + yellow inset bar, tabular right-aligned numbers. At 390 px: glass record cards.                                                                                                                                                       |
| Tabs                           | Segmented container (white @ 4 %, hairline, radius 18 px). The active tab is a solid yellow pill with `on-primary` text, not colour alone: it also has a fill change and `aria-selected`.                                                                                                                                                                |
| Dialog                         | `glass-strong`, yellow 25 % border, floating shadow, radius 24 px, `kin` entrance, blurred overlay. Focus trap, Escape, focus restored to the trigger.                                                                                                                                                                                                   |
| Toast                          | Bottom-centre pill, `glass-strong`, solid yellow border, yellow glow, `tin` entrance. Announced with `aria-live="polite"`. Errors that need action stay in the page.                                                                                                                                                                                     |
| Command palette (new, web)     | Ctrl/⌘ K. 560 px, radius 22 px, search field, routes and actions allowed for the current role, arrow keys + Enter, Escape closes and restores focus. The selected row gets a yellow tint. Only approved routes.                                                                                                                                          |
| Account menu (new)             | Avatar summary pill. 290 px menu with the user name, role, the session actions and "Sair". In the prototype it also switches users: that is demo-only.                                                                                                                                                                                                   |
| Sidebar + nav item             | Floating glass, 256 px. Item 44 px, radius 14 px, slides 4 px on hover. Active: yellow tint, yellow text and icon, yellow inner ring + soft glow, `aria-current="page"`.                                                                                                                                                                                 |
| Status strip (new)             | Green or yellow pill with a pulsing dot and the real sync time.                                                                                                                                                                                                                                                                                          |
| Timeline                       | Lavender 2 px line. The latest event's dot is yellow with a glow, the others are hollow lavender. The labels and timestamps carry the meaning.                                                                                                                                                                                                           |
| Drop zone                      | Dashed lavender 2 px, radius 28 px, lifts and turns yellow on hover or drag.                                                                                                                                                                                                                                                                             |
| Source fragment (`trecho`)     | 6 px radius, canvas fill, lavender border, 11.5 px. Shows the exact text the agent read.                                                                                                                                                                                                                                                                 |
| Mobile action bar / bottom nav | `glass-strong` / canvas-secondary @ 85 % + blur, yellow hairline, 48 px targets, the active item gets a yellow tint and its icon lifts 2 px and scales to 1.1.                                                                                                                                                                                           |
| Brand lockup                   | Mark tile + wordmark + divider + area word with shimmer + breathing dot.                                                                                                                                                                                                                                                                                 |

### Domain status mapping

| Domain     | Display label (pt-BR)  | Semantic variant |
| ---------- | ---------------------- | ---------------- |
| Customer   | Ativo                  | success          |
| Customer   | Bloqueado              | error            |
| Customer   | Inativo                | neutral          |
| Order      | Rascunho               | neutral          |
| Order      | Enviando               | info             |
| Order      | Enviado ao ERP         | success          |
| Order      | Erro de envio          | error            |
| Order      | Bloqueado por crédito  | warning          |
| Order      | Aguardando financeiro  | warning          |
| Order      | Aprovado               | info             |
| Order      | Recusado               | error            |
| Order      | Cancelado              | neutral          |
| Receivable | Pago                   | success          |
| Receivable | Em aberto              | neutral          |
| Receivable | Vencido                | warning          |
| Contract   | Em dia                 | success          |
| Contract   | Avisar até dd/mm/aaaa  | warning          |
| Contract   | Prazo de aviso vencido | error            |
| Contract   | Vencido                | neutral          |
| Churn risk | Alto                   | error            |
| Churn risk | Médio                  | warning          |
| Churn risk | Baixo                  | neutral          |

The receivable mapping is a proposed visual extension of the existing ERP states; it does not add a new backend requirement. Map to existing domain identifiers rather than deriving status from a display string. Use separate semantics for customer blocking, transmission errors and credit restrictions even when some colors are shared. Contract states come from the API (F21, RN-11): a notice deadline that passed while the contract still runs is the urgent case (error); an ended contract is history (neutral).

## Cross-platform implementation

- **Token source.** Mobile still owns `src/styles/tokens.json`. Add the new groups: `gradients`, `elevation`, `blur`, `easing`, and the motion `delay`.
- **Web sync script.** `scripts/sync-design-tokens.mjs` currently projects only `colors`, `radius`, `typography`, `motion` (duration + easing) and `spacing`.
  - Extend `generate()` to emit `--shadow-*`, `--blur-*`, `--ease-*` and gradient custom properties.
  - Keep spacing out of `@theme`, as ADR 0002 explains.
  - This is a code change: it follows the normal task/TDD/PR flow and needs an ADR entry. It must not be done as part of this document.
- **Keyframes** live in a single web stylesheet. Names: `rise`, `hdr`, `pop`, `kin`, `tin`, `grow`, `barup`, `flash`, `dp`, `dw`, `pl`, `sp`, `sh`, `brs`, `brp`, `drift`, `kb`, `spinA`, `bl`, `seamf`. Components reference the names and do not redefine them.
- **The atmosphere canvas and the truck** are a web-only module: lazy-loaded, removable, with no business logic. They must not ship in the mobile bundle.
- **React Native:**
  - Glass falls back to solid surfaces unless a blur dependency is approved.
  - Entrances use the native-driver opacity and translate equivalents of `rise`, at the same durations.
  - No tilt or magnetic effects: there is no hover on touch.
  - Press feedback uses `scale(.96)`.
- **Dependency rule (unchanged).** No new packages without the approval process: fonts, blur, animation libraries.

## Verification before calling it done

- Screenshots at 390, 768 and 1280 px with motion **on** and **off**. Both must show the same information.
- Recalculate contrast on real pixels over the aurora, including the worst case behind glass and the input borders.
- **Keyboard-only pass:** focus visible on glass, the palette, menus and dialogs. Focus lands on the h1 after the truck transition.
- **Screen reader:** the canvas, truck, seam and decorative layers are `aria-hidden`. Toasts are announced.
- **Performance:** record a frame-rate trace on the login and on a dense table with the ambient layer on.
- Record honestly what was not tested.

## Review record

| Item                                                | Current state                                                                                                                                                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Palette                                             | Unchanged from the approved Midnight Radiance (2026-11-28)                                                                                                                                                                |
| v2 visual language (glass, shape, Bricolage, shell) | Implemented in the interactive prototype. **Approved** by Matheus (manager) on 2026-12-05, in the review of pull request #13 (ADR 0003). Not yet implemented in the repositories.                                         |
| Motion system                                       | Implemented in the prototype. Lightning frequency reduced for a "serious" audience. Truck slowed by 20 % (2100 ms). Count-up removed. Pointer-chasing arc, power grid and login rings removed. Login card fixed in place. |
| Ambient default                                     | Electric constellation. Circuit board kept as an alternative. Final choice pending.                                                                                                                                       |
| Reduced motion                                      | Prototype: always on, with a manual switch. Product default: **open decision** (recommended: honour the OS).                                                                                                              |
| v1 document                                         | Archived unchanged in `docs/design/midnight-radiance-v1-legacy.md` on 2026-12-05; every rule still in force is in this file.                                                                                              |
| Known gap                                           | Input border contrast in the prototype is 1.95:1. v2 requires the full-opacity `control-border`.                                                                                                                          |
| Client review                                       | Not yet presented to Sofia B. Record the date, channel, reviewer and decisions when it happens.                                                                                                                           |

## Do's and Don'ts

**Do**

- Keep the workspace calm and let the atmosphere carry the personality.
- Reserve yellow, and yellow glow, for what is live, selected or valuable. One hero per region.
- Use glass for grouping, with a visible `control-border` wherever a control's boundary matters.
- Play the entrance cascade once per screen change. Show numbers at their final value.
- Pair every looping status with text. Pair every colour state with a label.
- Provide the motion switch and a solid fallback for every blur.
- Keep the imagery about electrical materials and delivery: sparks, cables, the truck.
- Read this file before designing UI; follow approved requirements and reuse the shared components.
- Preserve all wireframe content at 390 px and desktop. Keep web and native tokens consistent.
- Document changes to approved tokens and components, update both platforms, and record stakeholder decisions.

**Don't**

- Animate numbers, block input during entrances, or replay animations on every re-render.
- Put glow, gradients or shimmer on body text, tables, errors or financial values that need precise reading (only the credit value and the hero KPI may glow).
- Tilt, parallax or move the login card or any form being filled in.
- Add more lightning, more particles or new looping effects inside content screens.
- Suggest electricity supply (power grids, energy meters) in the imagery.
- Use the hairline as the only control boundary, or yellow text on white.
- Copy the prototype bar, the user switcher or the annotation tags into the product.
- Claim approval, accessibility conformance or performance without evidence.
- Hide fields, statuses or actions to make a layout look cleaner. Do not invent menu routes, statuses, customer data or ERP behaviour.
- Hand-code v2 values (glass, glow, radii, fonts) in a screen before the tokens and shared components carry them.
- Use the legacy v1 document for new work, or install packages, redesign unrelated screens or connect APIs outside the approved task scope.
