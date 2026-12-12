## ADDED Requirements

### Requirement: Calendar of months of the evolution

The section "Evolução" SHALL offer a "Ver como calendário" control, next to
"Ver como tabela", that shows a calendar of months below them and hides it
again ("Ocultar calendário"). The calendar and the equivalent table SHALL never
be shown together: showing one SHALL hide the other. The calendar SHALL start
hidden when the page opens and SHALL span the full width of the section, with
its twelve months in four columns and three rows from 768 px wide, and in two
columns on narrower screens.

It SHALL show one year at a time, titled with the year, with its months from
January to December. Each listed month SHALL show its capitalized Portuguese
name ("Janeiro"), its revenue in reais (RN-13), below the revenue a small
comparison with the same month of the previous year, and a tag comparing it
with the year's average monthly revenue, which is the mean of the revenue of
every month the evolution lists in that year, the current month included:

- green "Acima do faturamento médio de 2026" when above the average;
- red "Abaixo do faturamento médio de 2026" when below it;
- grey "Dentro do faturamento médio de 2026" when equal to it;

where 2026 stands for the shown year; the tag keeps one line where the month
is wide enough and wraps only where it is not.

The comparison with the previous year SHALL be the change in percent from the
same month of the previous year, with one decimal and its sign, written as
"+12,4% vs. jan/2025": green when higher, red when lower, grey at "0,0%". The
last listed month (the current month, not yet closed) SHALL be compared with
the whole same month of the previous year and marked "(parcial)". When the
evolution does not list the same month of the previous year, the month SHALL
show "Sem dados de 2025" (naming that year) instead; when that month had
revenue 0, it SHALL show "Sem faturamento em mar/2025" (naming that month). Below the months, inside the calendar,
the average itself SHALL be shown in reais rounded to the cent, as "O
faturamento médio do ano de 2026 é de R$ 30.704,73".

The chosen month SHALL be marked as chosen. The calendar SHALL open on the
year of the chosen month, or the last listed year when no month is chosen, and
SHALL move to the year of a month chosen elsewhere, such as on a bar, while it
is open. "Ano anterior" and
"Próximo ano" SHALL move between the years of the listed months, each
unavailable at its end. A month that the evolution does not list SHALL be shown
unavailable, with its name only, and SHALL NOT be possible to pick; a listed
month with revenue 0 SHALL be possible to pick. When the evolution lists no
month at all, the calendar SHALL NOT be offered.

#### Scenario: Open the calendar

- **WHEN** nov/2026 is chosen and the manager presses "Ver como calendário"
- **THEN** the calendar shows 2026 with Janeiro to Dezembro, each listed month with its revenue in reais and its tag, and Novembro marked as chosen

#### Scenario: Above, below, and within the average

- **WHEN** the calendar shows 2026, whose twelve listed months average R$ 30.704,73, with Agosto at R$ 123.456,78 and Fevereiro at R$ 14.000,00
- **THEN** Agosto has the green tag "Acima do faturamento médio de 2026", Fevereiro the red tag "Abaixo do faturamento médio de 2026", and below the months the calendar says "O faturamento médio do ano de 2026 é de R$ 30.704,73"

#### Scenario: The average follows the shown year

- **WHEN** the calendar shows 2026 and the manager presses "Ano anterior"
- **THEN** the tags say "… do faturamento médio de 2025" and the line below the months gives the average of 2025

#### Scenario: Same month of the previous year

- **WHEN** the calendar shows 2026, with Agosto at R$ 123.456,78 against R$ 8.000,00 in ago/2025
- **THEN** below its revenue Agosto shows "+1.443,2% vs. ago/2025" in green

#### Scenario: The current month

- **WHEN** the last listed month is dez/2026, at R$ 0,00 so far against R$ 12.000,00 in dez/2025
- **THEN** Dezembro shows "-100,0% vs. dez/2025 (parcial)" in red

#### Scenario: No previous year to compare

- **WHEN** the calendar shows 2025, whose previous year the evolution does not list, or shows Março de 2026 while mar/2025 had revenue 0
- **THEN** the months of 2025 show "Sem dados de 2024", and Março de 2026 shows "Sem faturamento em mar/2025"

#### Scenario: A year with a single listed month

- **WHEN** the evolution lists 2024-12 to 2026-09 and the calendar shows 2024
- **THEN** Dezembro shows its revenue and the grey tag "Dentro do faturamento médio de 2024", the line below the months says "O faturamento médio do ano de 2024 é de R$ 0,00", and Janeiro to Novembro are unavailable

#### Scenario: No month chosen

- **WHEN** no listed month has revenue and the manager opens the calendar
- **THEN** the calendar shows the last listed year, and no month is marked as chosen

#### Scenario: Previous and next year

- **WHEN** the calendar shows 2026 and the manager presses "Ano anterior"
- **THEN** the calendar shows 2025, and "Próximo ano" goes back to 2026

#### Scenario: Ends of the history

- **WHEN** the calendar shows the year of the first listed month or the year of the last one
- **THEN** "Ano anterior" or "Próximo ano", respectively, is unavailable and pressing it changes nothing

#### Scenario: Months outside the history

- **WHEN** the evolution lists 2024-12 to 2026-09 and the calendar shows 2026
- **THEN** Outubro to Dezembro are unavailable, without an amount or tag, and pressing one chooses nothing

#### Scenario: Month without revenue

- **WHEN** a listed month has revenue 0
- **THEN** the calendar shows it with R$ 0,00 and it can be picked

#### Scenario: One panel at a time

- **WHEN** the table is shown and the manager presses "Ver como calendário"
- **THEN** the calendar is shown and the table is hidden, and pressing "Ver como tabela" then shows the table and hides the calendar

#### Scenario: Hide the calendar

- **WHEN** the calendar is shown and the manager presses "Ocultar calendário"
- **THEN** the calendar is hidden

### Requirement: Choosing a month from the calendar

Picking a month in the calendar SHALL choose it as choosing its bar does: its
detail by seller and by category SHALL be shown, its bar marked, and the
address SHALL carry `mes=YYYY-MM` with the week and the seller kept. The
calendar SHALL stay open, with the picked month marked as chosen and the focus
on it.

#### Scenario: Pick a month

- **WHEN** nov/2026 is chosen and the manager picks Março in 2025 in the calendar
- **THEN** the detail of março de 2025 by seller and by category is shown, the address carries `mes=2025-03`, and the calendar stays open on 2025 with Março marked as chosen and focused

#### Scenario: Week and seller are kept

- **WHEN** a week and a seller are chosen and the manager picks a month in the calendar
- **THEN** the address keeps the week and the seller

#### Scenario: A month chosen elsewhere

- **WHEN** the calendar shows 2025 and the manager chooses the bar of ago/2026
- **THEN** ago/2026 is chosen and the calendar shows 2026 with Agosto marked as chosen

### Requirement: The calendar works by keyboard

When the calendar opens, the focus SHALL move to the chosen month of the shown
year, or its last available month. The arrow keys SHALL move the focus between
the available months of the shown year, left and right by one month and up and
down by one row of the current layout (four months, or two on narrow screens),
and SHALL stop at the edges of the year. The months SHALL be one Tab stop, and
the year controls SHALL be reachable with Shift+Tab from the months; after a
year change, the months' Tab stop SHALL be the chosen month of that year, or
its last available month. Enter or Space SHALL pick the focused month, and
Escape SHALL close the calendar and return the focus to "Ver como calendário".
The focus SHALL always be visible.

#### Scenario: Reach a month with the arrows

- **WHEN** the calendar opens on 2026 with Novembro chosen, four months per row, and the manager presses the left arrow twice, the up arrow, the down arrow, and Enter
- **THEN** the focus passes Setembro and Maio, and setembro de 2026 is chosen

#### Scenario: Edge of the year

- **WHEN** the focus is on Dezembro and the manager presses the right arrow or the down arrow
- **THEN** the focus stays on Dezembro and the calendar still shows the same year

#### Scenario: Another year by keyboard

- **WHEN** the calendar shows 2026 and the manager presses Shift+Tab from the months to "Ano anterior", presses Enter, returns to the months with Tab, and picks Março with the arrows and Enter
- **THEN** março de 2025 is chosen

#### Scenario: Close with Escape

- **WHEN** the calendar is open and the manager presses Escape
- **THEN** the calendar is hidden, the chosen month is unchanged, and the focus is on "Ver como calendário"

### Requirement: The calendar fits a phone

At 390, 768, 1024, and 1280 px the calendar SHALL have no horizontal page
scrolling and no axe violation, and every month SHALL be at least 24 by 24 px.

#### Scenario: 390 px

- **WHEN** the manager opens the calendar at 390 px
- **THEN** the months are in two columns, every month is at least 24 by 24 px, there is no horizontal scrolling, and there is no axe violation

#### Scenario: Wide screen

- **WHEN** the manager opens the calendar at 1280 px
- **THEN** the months are in four columns and three rows across the width of the section
