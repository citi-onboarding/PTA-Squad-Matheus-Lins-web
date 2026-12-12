## Context

See `proposal.md` for the motivation and `specs/dashboard/spec.md` for the
behavior. The section "Evolução" (change `f15-monthly-revenue`) already has the
chosen month, derived by `chosenMonth` from `?mes=` and the listed months
(F15 design D1, D2), and an `onChoose` that writes it. The equivalent table
(F15 design D5) owns its open state and a hand-turned semester that it keeps
only while the chosen month is the same. `DESIGN.md` has no calendar or
date-picker component; it has v2 buttons, the focus ring, and the tokens for a
selected state.

## Goals / Non-Goals

**Goals:**

- Reuse the chosen month and `onChoose` as they are; the calendar adds no
  chosen-month state and no request.
- Keep the calendar in the `dashboard` feature; nothing new in `src/shared`.

**Non-Goals:**

- A reusable date picker: only this section needs one now.
- Changing how a bar or a table row chooses a month.

## Decisions

### D1. An own grid of months, not `<input type="month">`

The calendar is a panel with a heading for the year, "Ano anterior" and
"Próximo ano" buttons, and a group of twelve month buttons. Settled by the task
owner on 2026-12-11.

- Alternative: `<input type="month">` with `min`/`max`. Rejected: Firefox and
  Safari on desktop show it as a text field without a month calendar, its popup
  cannot be styled with the v2 tokens, and it cannot show the revenue of each
  month.
- Alternative: a date-picker library. Rejected: the task forbids a new
  dependency without approval, and a month grid is small.

### D2. One panel at a time below the row of controls; picking keeps it open

"Ver como tabela" and "Ver como calendário" are buttons with `aria-expanded`
and `aria-controls` in one row; their labels become "Ocultar tabela" and
"Ocultar calendário". Revised on 2026-12-11 by the task owner after trying the
first version: only one panel is open at a time. The section keeps one state,
which panel is open (none, the table, or the calendar), instead of two
booleans, so two open panels cannot be represented. It stays component state,
not in the address (F15 design D5).

On opening, the focus moves to the month that holds the grid's Tab stop (D4),
because the card asks that the arrows reach any month right after opening.
Picking a month keeps the calendar open, with the focus on the picked month,
so the manager can compare months without reopening it (task owner,
2026-12-11). Escape closes the calendar and returns the focus to its button.

- Alternative: close on pick (first version). Rejected by the task owner after
  trying it.
- Alternative: both panels open together (first version). Rejected by the task
  owner: they repeat the same months twice.
- Alternative: a floating popover or a modal dialog. Rejected: positioning and
  care at 390 px for the first; the second hides the chart and the detail.

### D3. Full width, four columns from 768 px and two below

The calendar spans the section's width. The months are a CSS grid of two
columns below 768 px and four columns (three rows) from 768 px, the `md`
breakpoint (task owner, 2026-12-11). Two columns leave about 160 px per month
at 390 px, enough for "R$ 1.254.897,98" and the tag on two lines.

The calendar's own panel, around the year controls, the months, and the
average line, has a purple gradient of its own (task owner, 2026-12-11): the
design system's `aurora` gradient over `canvas-secondary`, deeper and softer
than the months' glass, so each month card still reads as a card against it.
The months add the KPI tiles' `shadow-card` to keep that edge.

Each month is a card-like button on the glass gradient of the dashboard's KPI
tiles (`glass`, `border-hairline`). It shows its capitalized name ("Fevereiro"),
its revenue in reais with tabular figures, its change from the same month of
the previous year (D8), and its tag (D7). The button's accessible name is its
own text ("Agosto R$ 123.456,78 +1.443,2% vs. ago/2025 Acima do faturamento
médio de 2026"), and the group is labelled by the year heading, so
the year is announced when the focus enters the group. No `aria-label`
replaces the text, so axe's `label-content-name-mismatch` cannot fail.

- Alternative: four columns at every width. Rejected by the task owner: about
  75 px per month at 390 px.
- Alternative: one column on a phone. Rejected by the task owner: twelve rows.

The chosen month carries `aria-pressed="true"` and the v2 selected style
(primary border and tint). A month the API does not list is a native
`disabled` button with its name only, without the glass: it cannot be pressed,
and assistive technology announces it as unavailable.

### D4. One Tab stop with arrow keys (roving tab index)

Only one month button has `tabindex="0"`: the focused one, which starts as the
chosen month when it is in the shown year, otherwise the last available month
of that year. Left and right move by one month, up and down by one row of the
current layout, skipping unavailable months, and stop at the edges of the year
(task owner, 2026-12-11). The row length comes from the same `(min-width:
768px)` query as the grid, through the shared `useMediaQuery` (two months when
it does not match, as in jsdom), so the step always matches what is seen.
Enter and Space are the buttons' own activation. Year changes keep the focus on
the year button and reset the Tab stop by the same rule. At the first and the
last year, the year buttons carry `aria-disabled="true"` and do nothing, rather
than native `disabled`: pressing "Ano anterior" into the first year would
otherwise disable the focused button and drop the focus to the page.

- Alternative: every month its own Tab stop, like the bars (F15 design D4).
  Rejected: the card asks for arrows, and twelve stops per year make Tab slow.
- Alternative: `role="grid"` with rows and cells. Rejected: a group of buttons
  gives the same arrow behavior with fewer roles to get right.
- Alternative: arrows that cross into the next or previous year. Rejected by
  the task owner.

### D5. Years and months derived from the listed months

Pure helpers in `lib/month-view.ts`: the years of the listed months
(ascending), the year of a month, and the twelve months of a year, each with
its listed total or as unavailable, and its comparison with the year's
average (D7). The calendar's shown year starts on the chosen month's year (or
the last year) each time it opens and follows a month chosen elsewhere, such
as a bar, while it is open (task owner, 2026-12-11, reversing an earlier
answer). Like the table's page (F15 design D5), a year turned by hand is kept
only while the chosen month is the same; a new chosen month brings the
calendar to its year, with no second chosen-month state. Months are
split as text, never parsed as dates (F15 design D7). When the API lists no
month, the calendar button is not shown, because there is no year to show; the
contract always lists 2025-01 to the current month, so this only guards an
answer outside the expected range.

### D6. No table recentring on a pick

The first version counted the calendar's picks so that a pick recentred an
open table. With one panel at a time (D2) the table is never open while the
calendar picks, so the count and its scenarios are removed, and the table
keeps only F15's rule (its page follows the chosen month while open).

### D7. The year's average and the month's tag

The average of a year is the mean of the revenue of every month the API lists
in that year, the current (partial) month and months of R$ 0,00 included (task
owner, 2026-12-11). The comparison is exact on integer cents: a month is above
when `total × count > sum`, below when `total × count < sum`, and within when
they are equal, so no rounding of the mean decides a tag. A year with one
listed month always has it within the average.

The tag is a small pill (`rounded-full`, border in the tone, the tone's
surface) in 10 px regular-weight type: green (`success`) "Acima do faturamento
médio de 2026", red (`error`) "Abaixo do faturamento médio de 2026", grey
(`neutral`) "Dentro do faturamento médio de 2026", naming the shown year (task
owner, 2026-12-11). It is one line wherever the month is wide enough (1280 px, measured on
2026-12-11) and wraps only where it is not (390, 768, and 1024 px): at 10 px
the longest tag needs about 180 px. The month's padding and the tag's are
slightly tighter for that.
The words carry the meaning; the colour only repeats it.

The 10 px type is an explicit exception to `DESIGN.md`, whose smallest step is
12 px (`caption`, and `chip` for status tags). The task owner approved it on
2026-12-11, after the review pointed it out, so that the tag keeps one line at
1280 px; at 12 px it wraps even there. It applies to this tag only and is not
a new step of the type scale.

- Alternative: a shorter "Abaixo da média de 2025" everywhere, or only on
  narrow screens. Rejected by the task owner.

Below the months, inside the calendar's border, one line gives the average so
the tags can be checked: "O faturamento médio do ano de 2026 é de R$ 30.704,73"
(task owner, 2026-12-11). The mean rarely falls on a whole cent, so the line
shows it rounded to the nearest cent (`Math.round` of the mean; totals are
never negative); the tags keep comparing without rounding. A month a fraction
of a cent from the mean can therefore read "acima" or "abaixo" while its total
equals the shown amount; that edge is accepted rather than letting rounding
decide a tag.

- Alternative: leave the current month out of the average. Rejected by the
  task owner.
- Alternative: compare against the rounded average. Rejected: the tag would
  depend on the rounding rule instead of on the months.

### D8. The same month of the previous year

Below its revenue, each listed month shows its change from the same month of
the previous year, from the months the section already has (task owner,
2026-12-11): `(total − previous) / previous`, written by `Intl.NumberFormat`
pt-BR as a percent with one decimal and `signDisplay: "exceptZero"`
("+12,4%", "-3,0%", "0,0%"), followed by "vs. jan/2025". Green (`success`) when
higher, red (`error`) when lower, grey when equal; the sign and the words carry
the meaning.

- The last listed month is the current, open month (the API lists up to the
  current Recife month, F15 design D1), so it is compared with the whole
  previous-year month and marked "(parcial)" (task owner). No browser clock is
  read.
- A previous-year month the API does not list (every month of 2025, because
  the history starts at 2025-01) shows "Sem dados de 2024"; a previous-year
  month of R$ 0,00 shows "Sem faturamento em mar/2025", because a change from
  zero has no percent.

- Alternative: compare the current month with the same days of the previous
  year. Rejected: it needs daily revenue, which no route serves.
- Alternative: show the difference in reais too. Not asked.

## Risks / Trade-offs

- [The focus moves when a disclosure opens, which a disclosure usually does not
  do] → The focus goes to a month inside the panel that just opened, and the
  button is right before it; this follows the card's keyboard criterion.
- [A partial current month is almost always "abaixo"] → Accepted by the task
  owner; the tag compares what was invoiced so far.
- [The tag text is long] → It wraps inside the month; two columns at 390 px
  leave room, and the e2e checks no horizontal scrolling.
- [Lifting the table's open state touches tested F15 code] → The F15 table
  tests run unchanged in Red and Green.

## Migration Plan

Not applicable: a front-end change with no data, route, or contract change.
Rollback is reverting the pull request.
