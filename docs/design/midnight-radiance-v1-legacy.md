---
version: alpha (legacy)
name: DistriLux — Midnight Radiance (legacy v1)
description: Superseded on 2026-12-05 by Midnight Radiance 2 in the root DESIGN.md. Kept unchanged as the record of the v1 system that the screens built up to F09 follow. Do not use it for new work.
superseded_by: DistriLux — Midnight Radiance 2 (Charged), ../../DESIGN.md
colors:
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
typography:
  page-title:
    { fontFamily: Manrope, fontSize: 32px, fontWeight: 700, lineHeight: 40px }
  page-title-mobile:
    { fontFamily: Manrope, fontSize: 26px, fontWeight: 700, lineHeight: 34px }
  section-title:
    { fontFamily: Manrope, fontSize: 24px, fontWeight: 600, lineHeight: 32px }
  financial-display:
    { fontFamily: Manrope, fontSize: 32px, fontWeight: 700, lineHeight: 40px }
  subtitle:
    { fontFamily: Manrope, fontSize: 18px, fontWeight: 600, lineHeight: 26px }
  body: { fontFamily: Inter, fontSize: 16px, fontWeight: 400, lineHeight: 24px }
  body-small:
    { fontFamily: Inter, fontSize: 14px, fontWeight: 400, lineHeight: 20px }
  label:
    { fontFamily: Inter, fontSize: 14px, fontWeight: 500, lineHeight: 20px }
  action:
    { fontFamily: Inter, fontSize: 14px, fontWeight: 600, lineHeight: 20px }
  caption:
    { fontFamily: Inter, fontSize: 12px, fontWeight: 400, lineHeight: 18px }
  financial-table:
    {
      fontFamily: Inter,
      fontSize: 14px,
      fontWeight: 400,
      lineHeight: 20px,
      fontFeature: '"tnum" 1',
    }
rounded:
  badge: 4px
  control: 8px
  card: 12px
  dialog: 16px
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
motion:
  feedback: { duration: 150ms, timingFunction: ease-out }
  tab: { duration: 180ms, timingFunction: ease-out }
  overlay: { duration: 220ms, timingFunction: ease-out }
  toast: { duration: 200ms, timingFunction: ease-out }
  progress: { duration: 350ms, timingFunction: ease-out }
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "{spacing.sm}"
    height: 44px
  button-primary-hover:
    {
      backgroundColor: "{colors.primary-hover}",
      textColor: "{colors.on-primary}",
    }
  button-primary-pressed:
    {
      backgroundColor: "{colors.primary-pressed}",
      textColor: "{colors.on-primary}",
    }
  button-secondary:
    backgroundColor: "{colors.surface-interactive}"
    textColor: "{colors.text}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "{spacing.sm}"
    height: 44px
  button-outline:
    backgroundColor: transparent
    textColor: "{colors.text-accent}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    height: 44px
  button-disabled:
    {
      backgroundColor: "{colors.neutral-surface}",
      textColor: "{colors.text-secondary}",
    }
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "{spacing.sm}"
    height: 44px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: "{spacing.md}"
  table:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body-small}"
    rounded: "{rounded.control}"
  status-success:
    {
      backgroundColor: "{colors.success-surface}",
      textColor: "{colors.success}",
      rounded: "{rounded.badge}",
      typography: "{typography.caption}",
    }
  status-error:
    {
      backgroundColor: "{colors.error-surface}",
      textColor: "{colors.error}",
      rounded: "{rounded.badge}",
      typography: "{typography.caption}",
    }
  status-warning:
    {
      backgroundColor: "{colors.warning-surface}",
      textColor: "{colors.warning}",
      rounded: "{rounded.badge}",
      typography: "{typography.caption}",
    }
  status-neutral:
    {
      backgroundColor: "{colors.neutral-surface}",
      textColor: "{colors.neutral}",
      rounded: "{rounded.badge}",
      typography: "{typography.caption}",
    }
  status-info:
    {
      backgroundColor: "{colors.info-surface}",
      textColor: "{colors.info}",
      rounded: "{rounded.badge}",
      typography: "{typography.caption}",
    }
  alert:
    {
      backgroundColor: "{colors.surface}",
      textColor: "{colors.text-secondary}",
      rounded: "{rounded.control}",
      padding: "{spacing.md}",
    }
  dialog:
    {
      backgroundColor: "{colors.surface}",
      textColor: "{colors.text}",
      rounded: "{rounded.dialog}",
      padding: "{spacing.lg}",
    }
  toast:
    {
      backgroundColor: "{colors.surface}",
      textColor: "{colors.text}",
      rounded: "{rounded.control}",
      padding: "{spacing.md}",
    }
  tab-active:
    {
      backgroundColor: "{colors.canvas-secondary}",
      textColor: "{colors.primary}",
      typography: "{typography.action}",
    }
  tab-inactive:
    {
      backgroundColor: "{colors.canvas-secondary}",
      textColor: "{colors.text-secondary}",
      typography: "{typography.label}",
    }
  loading:
    {
      backgroundColor: "{colors.surface-interactive}",
      textColor: "{colors.text-secondary}",
    }
  empty-state:
    {
      backgroundColor: "{colors.canvas-secondary}",
      textColor: "{colors.text-secondary}",
      rounded: "{rounded.card}",
      padding: "{spacing.lg}",
    }
  credit-summary:
    {
      backgroundColor: "{colors.surface}",
      textColor: "{colors.text}",
      rounded: "{rounded.card}",
      padding: "{spacing.md}",
    }
  progress-track:
    {
      backgroundColor: "{colors.progress-track}",
      rounded: "{rounded.pill}",
      height: 8px,
    }
  progress-fill:
    {
      backgroundColor: "{colors.primary}",
      rounded: "{rounded.pill}",
      height: 8px,
    }
  timeline:
    {
      backgroundColor: "{colors.surface}",
      textColor: "{colors.text}",
      padding: "{spacing.md}",
    }
  app-header:
    {
      backgroundColor: "{colors.canvas}",
      textColor: "{colors.text}",
      height: 64px,
    }
  sidebar:
    {
      backgroundColor: "{colors.canvas-secondary}",
      textColor: "{colors.text-secondary}",
      width: 248px,
    }
  mobile-nav:
    {
      backgroundColor: "{colors.canvas-secondary}",
      textColor: "{colors.text-secondary}",
    }
  mobile-action-bar:
    {
      backgroundColor: "{colors.surface}",
      textColor: "{colors.text}",
      padding: "{spacing.md}",
    }
---

# DistriLux — Midnight Radiance (legacy v1)

> **Legacy. Do not use this file for new work.** Midnight Radiance 2 in the root [`DESIGN.md`](../../DESIGN.md) is the visual standard from 2026-12-05 onwards (approved by Matheus, manager; see [ADR 0003](../adr/0003-midnight-radiance-2.md)). Every v1 rule still in force was carried into `DESIGN.md`, so that file alone is the source of truth. This copy is the v1 text as it stood on `main` on 2026-12-05, kept only to explain screens built before v2 until they are migrated. Where the two disagree, `DESIGN.md` wins.

**Status.** Midnight Radiance was approved internally by the squad and manager, as confirmed in the F04 handoff on 2026-11-28. The fixture-backed visual proposal is implemented. The requester approved the visual proposal and reported forwarding it for validation on 2026-11-29. Feedback is pending. The recipient, channel and client receipt are unconfirmed.

**Scope:** F04, PTA 2026.2. Web portal (React/Tailwind) and manager application (React Native/Expo). The only screen redesign in F04 is the customer record, at 390 px and wide desktop. The PRD and Product-approved wireframe define screens, information, flow and states. Midnight Radiance defines their visual presentation.

**Source of truth:** the F04 task, approved PRD (sections 10 and 10.1), Product-approved wireframe and repository instructions determine product requirements. The Midnight Radiance catalogue dated 27 November 2026 supplies the approved visual identity. Resolve discrepancies with the team, never remove wireframe information to fit a concept. Keep this document and platform token implementations synchronized. The team-edition offline wireframe became available and informed the separately approved visual prototype. Its PRD comparison documents states and transitions that the team edition leaves open. The repository deliverable remains fixture-backed. Web uses the versioned snapshot and Tailwind 4 projection. The portal owns the web customer record at 390 CSS px and wide desktop. See [ADR 0001](../adr/0001-midnight-radiance.md).

## Overview

Operational sophistication: a calm, precise, high-contrast commercial workspace. Dark purple establishes a continuous canvas; lighter purple surfaces organize work; saturated yellow directs attention; soft white and lavender keep dense information readable. The interface should feel like a purpose-built business tool, not a promotional landing page, gaming dashboard or generic AI template.

Optimize for rapid customer lookup, clear financial interpretation and reliable interaction. Make the current page, key information and next action evident. Use the existing brand assets without inventing or redesigning the logo. Do not implement business logic, API integration, additional screens or a second theme as part of F04.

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

## Typography

Use Manrope for headings and important numeric displays; Inter for dense reading, navigation, controls, tables and metadata. The type tokens define the exact proposed sizes, weights and line heights. The 12 px caption is for secondary information only; never use it for critical instructions or essential financial values. Avoid excessive all-caps and avoid very light weights on dark backgrounds.

- Web: prefer scalable `rem` equivalents and system sans-serif fallbacks. Mobile: translate token sizes to logical units and respect native font scaling. Do not fix text containers so that larger fonts clip.
- Use tabular numerals for comparable financial values wherever supported and verify the feature on each platform. Right-align numeric table columns. Keep currency signs and amounts together when possible, but permit graceful layout reflow for long values.
- Load actual font families and required weights before visual approval. The previous PDF used Inter Display as a Manrope substitute. No font rendering, package compatibility or licensing checks have been executed in either boilerplate for this draft.

## Layout

Use the 4 px spacing scale from the tokens. Prefer 16 px internal spacing, 24 px between related groups and 32 px between major sections; compact tables may use smaller spacing without sacrificing readability. Keep related information together with alignment and whitespace rather than wrapping each individual value in a card.

**Wide web:** start with a 64 px header, 240–256 px sidebar and 24–32 px content margins. The 248 px sidebar token is a proposed midpoint. Keep main content fluid and allow a reading-friendly width on wide screens. Navigation comes from the approved prototype, not this document.

**Mobile:** use 16 px horizontal margins, a 56–64 px header, safe areas, and a bottom navigation or collapsible menu as appropriate to the approved user flow. Use at least 48 logical px for main touch targets; web controls start at 44 px. These are design targets, not claims of tested conformance. Avoid fixed heights on text-heavy content.

**Responsive behavior:** at 390 CSS px / logical viewport width, render tabular records as labeled cards without dropping fields, statuses or actions. Stack groups as space requires; permit vertical scrolling. No horizontal page scrolling. Start with a provisional web breakpoint of 768 px for table-to-card and sidebar transitions; adjust based on actual content and validate at 390 px, wider viewports and increased text size. Do not force an equivalent CSS breakpoint into native components: use available width. Sticky actions must not obscure content, navigation, keyboard or focused elements.

**Customer record:** use the offline wireframe as a content inventory. The conceptual layout can emphasize customer identity/status, credit and financial information, then related details and the principal action, only where supported by the PRD or the approved reference. Preserve every original information field, action and state. Long legal names, codes and amounts must wrap or reflow without loss. Use fixture data for F04; no ERP calls or credit calculations are part of this task.

## Elevation & Depth

Create hierarchy with the canvas → secondary canvas → surface → interactive surface sequence. Default elevation is flat; use a subtle border or separator to organize information. Use a restrained shadow only for a genuinely floating surface (popover, modal or transient toast) where necessary. Dialogs use the overlay token and a clear visible boundary. Do not add decorative gradients, glows, glass effects or heavy shadows by default.

## Shapes

Use 4 px for compact status labels, 8 px for fields/buttons, 12 px for grouped cards and 16 px for dialogs. Full rounding is reserved for progress tracks or genuinely circular elements. Avoid making every button a pill or enclosing every icon in a decorative square.

Icon family: Lucide, with matching outline icons on web and native. Package adoption follows the dependency approval process. Use 16 px for inline icons, 20 px for controls, 24 px for navigation and 32 px sparingly. Stroke width: 1.75–2 logical px. Icons are supporting cues; actionable icons need accessible names and adequate hit targets. Do not substitute an invented symbol for the official logo.

## Motion & Micro-interaction

Use the named motion tokens for interaction feedback (150 ms), tabs (180 ms), overlays (220 ms), toast entry (200 ms) and progress transitions (350 ms). Motion should explain a state change, not decorate the interface. Honor reduced-motion preferences on both platforms; preserve all feedback when animations are disabled. Use loading text with the visual indicator; avoid indefinite blocking or unnecessary skeleton animations. Never imply a successful operation before it actually succeeds.

## Voice & Content Strategy

Product-facing copy is Brazilian Portuguese (pt-BR). Code, identifiers and repository documentation remain English. Prefer concise, specific language: say what happened, what it means and what the user can do. Avoid marketing slogans inside routine workflow screens.

Display monetary values in BRL with two decimal places (`R$ 35.000,00`). Accept integer cents from the data contract and format only for display (for example, 3500000 cents → R$ 35.000,00). Do not introduce floating-point storage or credit business rules. A missing amount is not zero: show an explicit unavailable state. Use pt-BR dates (dd/MM/yyyy) where appropriate; do not invent timestamps, update status or silently change date semantics.

Distinguish empty data, no search results, loading and failure. Example empty result: “Nenhum cliente encontrado.” Example error: “Não foi possível carregar os clientes. Tente novamente.” Provide a retry action only when supported by the workflow. Do not expose technical traces, secrets or personal data in error messages. Examples are illustrative, not claims about the live product.

## States

Keep loading, empty, request error, offline and access denied visually distinct. Use a descriptive title or label with text and a semantic cue. Preserve accessible names and announcements where appropriate. Show recovery actions only when supplied by an approved flow.

- **Offline.** Show an explicit no-connection message such as “Sem conexão”. Use a persistent neutral or warning presentation with a readable label. For the manager app (US-016), retain the last loaded numbers and show their fetch time when those values are supplied. An unavailable snapshot is distinct from zero or a successful refresh. Fixtures represent each state in F04.
- **Permission denied.** Use an explicit access message such as “Você não tem acesso a esta página” when appropriate for the portal. In the manager context, explain that access is limited to management when the supplied state indicates that restriction. Suppress protected content and restricted actions for the denied presentation. The caller supplies authorization state.
- **Loading, empty and error.** Keep labels meaningful and preserve relevant context. Provide a retry action only when supported, and avoid displaying invented timestamps or data.

## Components

All component contracts must be reusable on web and mobile using shared semantic tokens. APIs may differ by platform; behavior and meaning should not. The ADR must compare options, explain library choices and document dependency impact. The following is the minimum F04 catalogue.

| Component             | Visual and behavioral contract                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                | Solid yellow for primary, purple for secondary (outline if needed), text/outline for tertiary. Support default, hover where available, pressed, focus, disabled and loading. Preserve accessible name and prevent duplicate actions during pending submission when applicable. A repeated action in a list names its item for assistive technology (`ariaLabel`, e.g. "Remover P0101").                                                                                                                                                                         |
| Input                 | Persistent visible label, purple surface, control-border, yellow focus, explicit helper/error text and semantic error outline. Placeholder is not a label. Support disabled and read-only where needed. A field repeated per line may add hidden label detail (`labelDetail`, e.g. "Quantidade" read as "Quantidade de P0101"); numeric fields use `inputMode="numeric"`; `maxLength` mirrors an API limit (the product search, 100).                                                                                                                           |
| Select                | Native select with the Input styling and a persistent visible label, at least 44 px tall; the first option names the unfiltered choice (for example "Todos").                                                                                                                                                                                                                                                                                                                                                                                                   |
| Card                  | Group related content on a purple surface. Noninteractive by default; interactive variant exposes role, focus, visible boundary and action.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Responsive table/list | Semantic table on web with headers, numeric alignment, status and actions. At 390 px, labeled cards retain the same data and action availability. Avoid relying solely on row color or hover. On web, `DataTable` renders the table from 768 px, or from 1024 px for column sets too wide for a tablet (caption read by screen readers), and the labelled cards below it, with the row action in both. A row that opens a record is clickable on its whole area through its own single link (stretched over the row), never through a click handler on the row. |
| Status badge          | Compact label and optional meaningful icon; map explicit domain states using the table below. Do not infer a new status from the visual design.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Alert/banner          | Attention, error and neutral variants; success may be used for feedback. Use a 3 px semantic accent, icon, clear title and useful description. Persistent critical messages remain visible.                                                                                                                                                                                                                                                                                                                                                                     |
| Modal/dialog          | Clear title, description, cancel/confirm actions where applicable, sensible initial focus. On web trap focus and restore it after close; support Escape when appropriate. Native equivalent supports screen reader and system back behavior.                                                                                                                                                                                                                                                                                                                    |
| Toast                 | Brief nonblocking feedback; success/error semantics, accessible announcements and dismissal. Critical or actionable errors must not exist only in a transient toast.                                                                                                                                                                                                                                                                                                                                                                                            |
| Tabs                  | Selected item with text and underline/marker, not color alone. Use proper tab semantics, focus and keyboard interaction on web; provide accessible selection on mobile.                                                                                                                                                                                                                                                                                                                                                                                         |
| Loading               | Labeled spinner or skeleton matching content geometry; do not fabricate loaded values. Distinguish loading from empty and failure.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Credit/value box      | Credit label, formatted amount, visible percentage and limit label, yellow progress fill on purple track. Receive data as props; clamp visual bar only for rendering and never hide an actual over-limit value. For missing data show unavailable; do not calculate policy.                                                                                                                                                                                                                                                                                     |
| Status timeline       | Chronological or reverse chronological according to approved wireframe, with explicit labels and timestamps. Never invent events or communicate state only through the dot color. On web, `StatusTimeline` is a labelled ordered list; each entry shows its title, timestamp, "por {who}", and the note.                                                                                                                                                                                                                                                        |
| Mobile action bar     | Total and one principal action, with safe area and adequate target size; fixed/sticky only where specified. Reserve content padding and avoid covering focus or keyboard. Fixed (`fixed`) only on the new order screen below 1024 px, as the "Resumo do pedido" region with the available limit, the order total, the available after the order, and the usage bar.                                                                                                                                                                                             |
| Header and navigation | Shared identity and selected state, accessible labels, mobile menu and desktop sidebar. Only approved routes and permissions; no new business logic.                                                                                                                                                                                                                                                                                                                                                                                                            |
| Empty/error states    | Explain the state and next action when applicable. Avoid excessive illustration; keep navigation and relevant filters usable.                                                                                                                                                                                                                                                                                                                                                                                                                                   |

### Domain status mapping

| Domain     | Display label (pt-BR) | Semantic variant |
| ---------- | --------------------- | ---------------- |
| Customer   | Ativo                 | success          |
| Customer   | Bloqueado             | error            |
| Customer   | Inativo               | neutral          |
| Order      | Rascunho              | neutral          |
| Order      | Enviando              | info             |
| Order      | Enviado ao ERP        | success          |
| Order      | Erro de envio         | error            |
| Order      | Bloqueado por crédito | warning          |
| Receivable | Pago                  | success          |
| Receivable | Em aberto             | neutral          |
| Receivable | Vencido               | warning          |

The receivable mapping is a proposed visual extension of the existing ERP states; it does not add a new backend requirement. Map to existing domain identifiers rather than deriving status from a display string. Use separate semantics for customer blocking, transmission errors and credit restrictions even when some colors are shared.

### Cross-platform implementation and verification

Keep the same semantic names and values in React and React Native/Expo. Adapt units, typography loading, safe areas and accessibility APIs to the platform. Do not assume that a browser component works in native. Prefer a single token source or a documented synchronization/check strategy if repositories cannot share a package. Preserve boilerplate Tailwind. Document any new dependency and rationale in the ADR before adopting it.

For F04, inspect the PRD and offline wireframe, compare libraries, record ADR, implement base components and layout, redesign only the customer record, and verify portal and app. The approved portal catalogue lives at `/design-system`, fixture-only and outside the session layout; do not add other routes solely for demonstration. Follow repository SDD/TDD gates and acceptance criteria.

Before presenting implementation as complete, capture actual screenshots at 390 px and wide desktop; check all wireframe fields against an inventory; test long names, large values, error, empty, loading and all status variants. Check actual foreground/background pairs, focus visibility, keyboard and screen-reader interaction, touch targets, text scaling and reduced motion. Run repository checks and CI. Use Impeccable for visual critique when installed; it does not override the PRD, OpenSpec, AGENTS.md or approved tokens. Record what could not be tested instead of asserting compliance.

### Stakeholder review record

| Item                         | Current state                                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Visual direction             | Midnight Radiance and `#FFD800` approved internally by the squad and manager. Confirmation recorded on 2026-11-28                     |
| Alternative                  | Lavender light direction and other yellow variants explored in the catalogue; no second theme required                                |
| Typography and icon library  | Manrope, Inter and Lucide integrated. Fonts rendered in Chromium and Expo Web.                                                        |
| Design-system library/ADR    | ADR 0001 accepted and implemented. Mobile owns the canonical tokens. The web projection pins the mobile commit in the token manifest. |
| Customer wireframe inventory | Team-edition HTML reviewed in the approved visual proposal. The PRD comparison records the source gaps.                               |
| Contrast                     | Sampled record pairs measured 7.27:1 to 13.74:1. Full component and assistive-technology evaluation remains open.                     |
| Proposal review              | Requester approval and forwarding for validation reported on 2026-11-29. Feedback pending. Client receipt and approval unconfirmed.   |
| Implementation / CI          | Variant REFACTOR complete. Local evidence recorded. Remote CI and merge pending.                                                      |

When the proposal is sent, record the actual date, channel, version, reviewer/role, feedback and resulting decisions. If feedback has not been received, record that honestly. Never fabricate an approval or a delivery event.

## Do's and Don'ts

**Do**

- Read this file before designing UI; follow approved requirements and reuse components.
- Use purple surface hierarchy and reserve yellow for high-priority emphasis; distinguish links, controls and status by more than color.
- Use visible labels, readable contrast, consistent alignment, tabular numbers and meaningful whitespace.
- Render and critique actual interfaces before claiming visual quality. Use real product references for principles, not copying.
- Preserve all wireframe content at 390 px and desktop. Keep web and native tokens consistent.
- Document changes to approved tokens and components, update both platforms, and record stakeholder decisions.

**Don't**

- Turn every value into a separate oversized card, use decorative icon containers everywhere or add competing primary buttons.
- Use yellow on white, white on yellow, or subtle purple-on-purple borders as the only required interactive cue.
- Add unnecessary gradients, glassmorphism, neon glows, decorative animation or invented logo assets.
- Hide fields, statuses or actions to make a layout look cleaner. Do not invent menu routes, customer data or ERP behavior.
- Install packages, redesign unrelated screens or connect APIs outside the approved task scope.
- Claim accessibility, responsive behavior, stakeholder approval or CI success without evidence.
