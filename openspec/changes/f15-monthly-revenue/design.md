## Context

See `proposal.md` for the motivation and `specs/dashboard/spec.md` for the
behavior. `/painel` already renders the `dashboard` feature (F13): the route
component keeps `semana` and `vendedor` in the address (F13 design D1), the
page denies itself on any 403 (F13 design D6), and the tables use the shared
`DataTable`. The backend routes of PR #36 answer `YYYY-MM` months, integer
cents, and an absolute `lastSyncAt`. `DESIGN.md` already specifies the monthly
revenue bars: `bar-muted` for the other bars, a yellow fill with a yellow
drop-shadow for the chosen bar, a hover to `text`, and the `barup` keyframe
(`scaleY(0 → 1)` from the bottom, 900 ms, delay `j × 28 ms`). The token
`bar-muted` exists; the `barup` keyframe does not yet.

## Goals / Non-Goals

**Goals:**

- Extend the `dashboard` feature in place (`types/`, `api/`, `queries/`,
  `lib/`, `components/`); no new feature, no shared component.
- The chart is accessible without a library: real focusable elements, a full
  text alternative, and the equivalent table.

**Non-Goals:**

- A reusable chart component in `src/shared`: only this screen needs it now.
- Axis ticks or gridlines with amounts: every amount is read from the focus,
  the chosen month, or the table.

## Decisions

### D1. Address parameter `mes`

`/painel?semana=…&vendedor=…&mes=2026-08`. The route component reads `mes`
with the other two and writes all three back on every change, so choosing a
month keeps the week and the seller and vice versa. The page, not the route,
decides whether `mes` is valid: a month is accepted only if it is one of the
months the API listed. This covers malformed text, months before 2025-01, and
future months with one rule and no browser clock, and the API is never asked
for a month it would answer with 400.

- Alternative: validate `mes` against "today in Recife" in the route, as the
  week does. Rejected: the API already defines the range; repeating it
  client-side duplicates the rule and depends on the browser clock.

### D2. The default month is derived, not written

Without a valid `mes`, the chosen month is the last listed month with
`totalCents > 0`, derived on each render; the address is not rewritten. It is
written only when the manager chooses a month. So `/painel` stays a clean
address, and a new month with revenue becomes the default by itself.

### D3. Bars as HTML buttons each drawing its bar in SVG, standing only when they fit

The chart is a list of `<button>` elements, one per month. Each button holds a
small SVG whose bar length is `totalCents / max` of the plot (a month of 0
draws nothing; when every month is 0, all bars are empty). The chosen bar
carries `aria-pressed="true"` and the selected style. Each button has the
accessible name "agosto de 2026, R$ 123.456,78".

- Standing: a CSS grid with one column per month, vertical bars growing from
  the bottom, and a row of labels under them (`jan`, `fev`, …, with the year
  on January).
- Lying: one row per month, the label `jan/2025` on the left and the button, a
  horizontal bar growing from the left, filling the rest of the row, at least
  28 px tall.

The layout follows the chart's measured width (a `ResizeObserver`), not a fixed
breakpoint: the bars stand only when
`width ≥ months × 28 + (months − 1) × 4` (28 px per bar and the 4 px gap).
Before the first measurement, and in a browser without `ResizeObserver`, they
lie, because that layout always fits. The reason is the 24 px target size of
WCAG 2.2 AA that the e2e axe run checks (`target-size`, `target-offset`): with
24 months the columns were 14 px wide at 390 px, 16.5 px at 768 px, and
24.8 px at 1024 px (measured on 2026-12-10), so the 25th month (January 2027)
would push 1024 px under the minimum. The months grow every month, so any fixed
breakpoint fails again later.

- Alternative: switch at the fixed `lg` (1024 px) breakpoint. Rejected: fails
  from 25 months between 1024 and about 1060 px.
- Alternative: switch at 1280 px. Rejected: only postpones the failure to
  about 33 months.
- Alternative: keep the breakpoint and record the limitation. Rejected: a
  known accessibility failure from January 2027.

The visible labels sit outside the buttons and are hidden from assistive
technology: a visible text that is not part of the button's name fails axe's
`label-content-name-mismatch`, and every month is already in the names.

- Alternative: one Tab stop with arrow keys between the bars (a listbox).
  Rejected: it changes the keyboard scenarios, and the bars stay 14 px targets
  for touch even though axe stops checking them.
- Alternative: one `<svg>` with focusable `<g role="button">` children.
  Rejected: native buttons give focus, Enter and Space, `aria-pressed`, and the
  focus ring for free; and axe does not check targets inside SVG, so the small
  targets would only be hidden from the check.

- Alternative: one `<svg>` with focusable `<g role="button">` children.
  Rejected: native buttons give focus, Enter and Space, `aria-pressed`, and the
  focus ring for free; focus styles and roles inside SVG are less consistent
  across browsers and screen readers.
- Alternative: a scrollable chart. Rejected: the spec asks for every bar
  visible at 390 px.

### D4. Keyboard: Tab reaches each bar

Each bar is its own Tab stop, as the card asks ("cada barra recebe foco"), and
Enter or Space chooses it, in both layouts. Choosing a month keeps the focus on
its bar while the detail loads; the chart stays mounted during the detail's
loading and errors, like the week controls of F13.

### D5. Equivalent table behind a disclosure, one semester per page

"Ver como tabela" is a button with `aria-expanded` and `aria-controls`; its
label changes to "Ocultar tabela". Its open state is component state only. The
table is a `DataTable` (cards on a phone) with the columns "Mês" (`jan/2025`)
and "Faturamento"; the month cell is a button with `aria-pressed` that chooses
the month, so the table is a full alternative to the chart for choosing.

The table shows one semester (`YYYY-1` for January to June, `YYYY-2` for July
to December), at most 6 rows, under a heading "2º semestre de 2026" between
"Semestre anterior" and "Próximo semestre" (disabled at the ends of the
history). The semester is component state, not in the address, like the open
state: it starts on the chosen month's semester (the last one without a chosen
month) and follows a month chosen while the table is open, so the marked row
stays visible. Asked on 2026-12-10: the full table of 24 rows was too long.

- Alternative: pages of 6 rows counted from the end. Rejected: pages would
  cut across semesters and years, and a semester is how the manager reads the
  history.

### D6. Month detail

A heading with the month in full ("Agosto de 2026") and its total, then two
`DataTable`s, "Por vendedor" and "Por categoria", in the API order, through the
existing revenue table of the week (`RevenueTable`), promoted to its own file
in the feature during Refactor. An empty month shows `Alert` "Nenhum
faturamento neste mês." The table total is the API's `totalCents`; the page
does not re-add the rows.

### D7. Queries and errors

Two queries keyed by session: `["dashboard", "monthly-revenue", session]` and
`["dashboard", "monthly-revenue", session, month]`. The detail query runs only
when a month is chosen. Each block shows `LoadingIndicator` while pending and
`RetryAlert` on failure; a 403 from either joins the page-level denial of F13
design D6. `lastSyncAt` is parsed with `parseAbsolute` and shown with
`formatRecifeDateTime`; `YYYY-MM` is split as text and formatted with fixed
Portuguese month names, never parsed as a `Date`.

### D8. Section placement and motion

"Evolução" goes between the week's revenue and "Clientes em atraso". The
vertical bars grow with `barup` and the horizontal ones with `grow` (`scaleX`
from the left), both from `DESIGN.md` and added to the global stylesheet when
missing. The animation classes and the staggered delays are applied only when
`useMotionPreference()` allows motion: the global `html.rm` rule shortens
durations but not delays, so with `both` a delayed bar would stay invisible
and then jump in (review finding, 2026-12-10). The global rule is not changed,
as it serves every screen.

### D9. Value reference lines

Asked on 2026-12-10: the bars had no reading of their amounts. `valueTicks`
picks a round step (1, 2, 2.5, or 5 × 10ⁿ) so that at most N lines reach the
largest month, the last line at or above it, and the bars are drawn against
that last line, so bars and lines share one scale. N is 5 for standing bars
and 3 for lying bars, whose amounts sit in one row above the bars, where five
short amounts do not fit in about 250 px at 390 px. The amounts use the
compact `pt-BR` currency format (`R$ 40 mil`, `R$ 1,5 mi`). The lines are
white at low opacity, behind the bars, in a layer hidden from assistive
technology (every bar already announces its exact amount); the line amounts
use `text-secondary`. With standing bars a column of about 64 px on the left
holds the amounts, so the standing rule of D3 is applied to the measured width
minus that column.

- Alternative: lines at fixed fractions of the largest month (25 %, 50 %, …).
  Rejected: the amounts would be uneven (R$ 30.864,20) and hard to read.

## Risks / Trade-offs

- [Lying bars make the chart about 750 px tall with 24 months, and taller as
  the history grows] → vertical scrolling only;
  the table control and the month detail follow right after it.
- [The bar heights hide small months next to large ones] → amounts are always
  available by focus, selection, and the table; no logarithmic scale.
- [Other tests open `/painel` without answering the new routes] → the shared
  MSW handlers answer the monthly list with no month, so no month is chosen and
  the detail is never asked; the v2 screens e2e answers both routes, as F13
  did for its routes.
- [Backend PR #36 is not merged yet] → tests use the contract of PR #36
  through MSW; this pull request is merged after the backend one.

## Migration Plan

Front-end only. Rollback: revert the pull request; `/painel` returns to the F13
dashboard.
