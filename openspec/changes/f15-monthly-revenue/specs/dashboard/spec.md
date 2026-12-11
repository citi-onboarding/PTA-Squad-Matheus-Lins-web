## ADDED Requirements

### Requirement: Only the manager and finance see the revenue evolution

The revenue evolution and the detail of a month SHALL be shown only on the
dashboard of the manager and finance (RN-08). An API answer of 403 to the
monthly revenue or to the detail of a month SHALL show "Você não tem acesso a
esta página" for the whole page and no number.

#### Scenario: Manager

- **WHEN** the manager opens `/painel`
- **THEN** the page shows the section "Evolução"

#### Scenario: Seller

- **WHEN** a seller opens `/painel`
- **THEN** the page shows "Você não tem acesso a esta página" and no monthly revenue

#### Scenario: API refuses the monthly revenue

- **WHEN** the API answers 403 to the monthly revenue
- **THEN** the page shows "Você não tem acesso a esta página"

#### Scenario: API refuses the detail of a month

- **WHEN** the API answers 403 to the detail of the chosen month
- **THEN** the page shows "Você não tem acesso a esta página"

### Requirement: Month-by-month revenue evolution

The dashboard SHALL show, in a section "Evolução", one bar per month returned
by the API, from 01/2025 to the current month in ascending order, with a
length proportional to the month's revenue (US-015, RN-17): vertical bars side
by side when the section is wide enough for every bar to be at least 28 px
wide; otherwise one horizontal bar per month, each a full-width row at least
24 px tall, labelled `jan/2025`. A month without revenue
SHALL appear with R$ 0,00. Months SHALL be written abbreviated in Portuguese
(`jan/2025`; under the vertical bars `jan`, `fev`, …, with the year shown on
January),
never as `YYYY-MM`, and amounts in reais (RN-13). The section SHALL show the
date and time of the last ERP synchronization in Recife time, or say the ERP
has not been synchronized yet (US-002). The source of a month (spreadsheet or
ERP) SHALL NOT be shown.

#### Scenario: One bar per month

- **WHEN** the manager opens the dashboard and the API lists the months from 2025-01 to 2026-12
- **THEN** the section shows 24 bars, from jan/2025 to dez/2026, in that order

#### Scenario: Horizontal bars on a narrow screen

- **WHEN** the manager opens the dashboard at 390 px
- **THEN** each month is a horizontal bar in its own row, labelled jan/2025 to dez/2026, at least 24 px tall

#### Scenario: More months than the width allows

- **WHEN** the API lists 25 months and the page is 1024 px wide
- **THEN** the months are horizontal bars and every bar is at least 24 by 24 px

#### Scenario: Standing bars when they fit

- **WHEN** the API lists 24 months and the page is 1280 px wide
- **THEN** the months are vertical bars side by side

#### Scenario: Month without revenue

- **WHEN** a listed month has revenue 0
- **THEN** that month is shown with R$ 0,00

#### Scenario: Last synchronization

- **WHEN** the API reports the last ERP synchronization
- **THEN** the section shows its date and time in Recife time

#### Scenario: Never synchronized

- **WHEN** the API reports no synchronization
- **THEN** the section says the ERP has not been synchronized yet

### Requirement: Equivalent table of the evolution

The section SHALL offer a "Ver como tabela" control that shows a table of the
months of the evolution and their revenue in reais, in the same order as the
bars, and hides it again. The table SHALL start hidden when the page opens. It
SHALL show one semester at a time (January to June, or July to December, so
at most 6 rows), titled "1º semestre de 2026" or "2º semestre de 2026", with
"Semestre anterior" and "Próximo semestre" to move between the semesters of the
history, each unavailable at its end. The table SHALL open on the semester of
the chosen month, or the last semester when no month is chosen, and SHALL move
to the semester of a month chosen while it is open.

#### Scenario: Open the table

- **WHEN** the manager presses "Ver como tabela" with nov/2026 chosen
- **THEN** the table is titled "2º semestre de 2026" and lists jul/2026 to dez/2026, each with its revenue in reais

#### Scenario: Previous and next semester

- **WHEN** the table shows "2º semestre de 2026" and the manager presses "Semestre anterior"
- **THEN** the table shows "1º semestre de 2026" with jan/2026 to jun/2026, and "Próximo semestre" goes back

#### Scenario: Ends of the history

- **WHEN** the table shows the first semester of the history or the current one
- **THEN** "Semestre anterior" or "Próximo semestre", respectively, is unavailable

#### Scenario: A month chosen while the table is open

- **WHEN** the table shows "2º semestre de 2026" and the manager chooses the bar of mar/2025
- **THEN** the table shows "1º semestre de 2025" with mar/2025 marked as chosen

#### Scenario: Hide the table

- **WHEN** the table is shown and the manager presses the control again
- **THEN** the table is hidden

### Requirement: Value reference lines

The chart SHALL show reference lines at round amounts, in steps of 1, 2, 2.5,
or 5 times a power of ten, with the amount written in short reais (`R$ 40
mil`, `R$ 1,5 mi`), and the bars SHALL use the same scale as the lines, the
last line being at least the largest month. With vertical bars the lines SHALL
be horizontal, at most 5, with their amounts on the left; with horizontal bars
the lines SHALL be vertical, at most 3, with their amounts above the bars. The
amounts of the lines SHALL NOT be announced, as every bar announces its exact
amount. When no month has revenue, no line SHALL be shown.

#### Scenario: Lines on standing bars

- **WHEN** the largest month is R$ 43.800,00 and the bars stand
- **THEN** horizontal lines mark R$ 10 mil, R$ 20 mil, R$ 30 mil, R$ 40 mil, and R$ 50 mil

#### Scenario: Lines on lying bars

- **WHEN** the largest month is R$ 123.456,78 and the bars lie
- **THEN** vertical lines mark R$ 50 mil, R$ 100 mil, and R$ 150 mil

#### Scenario: No revenue

- **WHEN** every month has revenue 0
- **THEN** no reference line is shown

### Requirement: Choosing a month

The manager SHALL be able to choose a month from its bar or from its row of the
equivalent table. The chosen month SHALL be marked on the chart, and kept in
the page address as `mes=YYYY-MM` together with the chosen week and seller, so
a reload keeps it. Without a month in the address, the last month with revenue
SHALL be chosen. A month in the address that is not one of the listed months
SHALL be ignored, as if absent. When no listed month has revenue and none is in
the address, no month SHALL be chosen and no detail shown.

#### Scenario: Last month with revenue

- **WHEN** the manager opens the dashboard without a month in the address and the last month with revenue is 2026-11
- **THEN** 2026-11 is chosen and its detail is shown

#### Scenario: Choose a month from a bar

- **WHEN** the manager chooses the bar of ago/2026
- **THEN** the detail of ago/2026 is shown, its bar is marked as chosen, and the address carries `mes=2026-08`

#### Scenario: Choose a month from the table

- **WHEN** the manager chooses ago/2026 in the equivalent table
- **THEN** the detail of ago/2026 is shown and the address carries `mes=2026-08`

#### Scenario: Reload

- **WHEN** the manager reloads the page after choosing a month
- **THEN** the same month is chosen and its detail is shown

#### Scenario: Week and seller are kept

- **WHEN** a week and a seller are chosen and the manager chooses a month
- **THEN** the address keeps the week and the seller, and the weekly blocks keep showing them

#### Scenario: Unknown month in the address

- **WHEN** the address asks for a month that is malformed, before 2025-01, or after the current month
- **THEN** the last month with revenue is chosen

#### Scenario: No month with revenue

- **WHEN** every listed month has revenue 0 and no month is in the address
- **THEN** no month is chosen and no detail is shown, and any month can still be chosen

### Requirement: Revenue of a month by seller and by category

For the chosen month, the dashboard SHALL show its name in full (`Agosto de
2026`), its total in reais, and two tables: revenue by seller and revenue by
product category, in the API order (largest first). Each table SHALL add up to
the month total. Categories SHALL be shown as the API names them, including
"Sem categoria identificada". A chosen month without revenue SHALL show a
message instead of empty tables.

#### Scenario: Sellers and categories

- **WHEN** the chosen month has revenue of several sellers and categories
- **THEN** both tables list them from the largest revenue to the smallest, and each adds up to the month total

#### Scenario: Revenue without category

- **WHEN** part of the month's revenue has no identified category
- **THEN** the category table shows it as "Sem categoria identificada"

#### Scenario: Month without revenue

- **WHEN** the chosen month has no revenue
- **THEN** the detail says there was no revenue in that month

### Requirement: The evolution works by keyboard

Each bar SHALL be reachable with Tab, SHALL announce its month in full and its
amount in reais (for example "agosto de 2026, R$ 123.456,78") and whether it is
the chosen month, and SHALL be chosen with Enter or Space. The "Ver como
tabela" control and the table's month choices SHALL be usable by keyboard.

#### Scenario: Focus a bar

- **WHEN** the manager moves the focus to the bar of ago/2026 with Tab
- **THEN** the bar has the focus and announces "agosto de 2026" and its amount

#### Scenario: Choose by keyboard

- **WHEN** the bar of ago/2026 has the focus and the manager presses Enter
- **THEN** ago/2026 is chosen and its detail is shown

### Requirement: Loading and failure of the evolution

While the evolution or the detail of a month loads, the affected block SHALL
show a loading indicator. When one of them fails, that block SHALL show the
error message with "Tentar de novo", the chosen month SHALL be kept, and the
weekly revenue and the overdue customers SHALL keep working.

#### Scenario: Evolution fails

- **WHEN** the monthly revenue request fails
- **THEN** the section shows the error and "Tentar de novo", and the week's revenue is still shown

#### Scenario: Detail fails

- **WHEN** the detail request of the chosen month fails
- **THEN** the detail shows the error and "Tentar de novo", the bars stay, and retrying shows the same month

#### Scenario: Answer outside the contract

- **WHEN** the API lists a month that is not written as `YYYY-MM`, such as `2026-8`
- **THEN** the section shows the error and "Tentar de novo" instead of the bars

### Requirement: The bars follow the motion preference

The bars SHALL grow into place only when the portal's motion is on (the
"Movimento" switch, or the system preference when it was never used). With
motion off, every bar SHALL be shown at its final size at once, with no delay.

#### Scenario: Motion off

- **WHEN** the manager turned "Movimento" off and opens the dashboard
- **THEN** every bar is shown at its final size at once, without growing or waiting

### Requirement: The evolution fits a phone

At 390, 768, 1024, and 1280 px the section, the equivalent table, and the detail of a
month SHALL have no horizontal page scrolling and no axe violation, and every
bar SHALL be at least 24 by 24 px.

#### Scenario: 390 px

- **WHEN** the manager uses the evolution and the detail of a month at 390 px
- **THEN** each bar is at least 24 by 24 px, there is no horizontal scrolling, and there is no axe violation
