## Context

See `proposal.md` for the motivation and `specs/dashboard/spec.md` for the
behavior. The backend routes of task #22 are merged and answer integer cents,
civil dates (`weekStart`, `weekEnd` as `YYYY-MM-DD`), and an absolute
`lastSyncAt`. The portal already has the `dashboard` protected page (MANAGER,
FINANCE), the "Painel" menu item, `/painel` as the home of both roles, and the
customer record `/clientes/:code` with "Títulos vencidos". The visual model is
Midnight Radiance 2 (`DESIGN.md`, ADR 0004).

## Goals / Non-Goals

**Goals:**

- One feature, `src/features/dashboard/`, following the layout of the other
  features (`api/`, `queries/`, `types/`, `lib/`, `components/`), composed by a
  route component in `src/app/routes/`.
- The chosen week and the seller filter live in the address, like the filters
  of `churn-risks` and `history-load`.

**Non-Goals:**

- A shared KPI tile in `src/shared`: only this screen needs it now.
- Charts, and any change to the customer record or the API.

## Decisions

### D1. Address parameters `semana` and `vendedor`

`/painel?semana=2026-11-30&vendedor=Carla`. `semana` is any day of the week, as
the API accepts; the page sends it unchanged and shows the API's `weekStart`
and `weekEnd`. A reload, a link, and an error keep the week.

- Alternative: component state. Rejected: a reload or an error would return to
  the current week, against the task's error rule.

### D2. Week navigation: previous, next, and a date field

"Semana anterior" and "Próxima semana" move by seven days from the Monday of
the chosen day (civil-date arithmetic, no time zone; the same Monday the API
returns as `weekStart`). A native date field (`<input type="date">`, labelled
"Escolher semana", `max` = today in Recife) picks the week of any day.
"Próxima semana" is disabled when the chosen week contains today in Recife.

The controls depend only on the chosen day, not on the week's answer, so they
stay mounted, with the focus, while a week loads or fails; the field's draft
follows the chosen day without remounting. The native field reports each
keystroke of the year (0002, 0020, 0202), so a date is taken only once its year
has four digits.

- Alternative: a week picker component. Rejected: a new dependency or a custom
  widget with its own accessibility work, for a choice the date field and two
  buttons already cover by keyboard.

### D3. Four KPI tiles, one hero

"Faturamento da semana" is the hero tile (yellow border and value, one per
region, `DESIGN.md`). The others: "Semana anterior", "Diferença" (signed R$),
and "Variação" (signed %, one decimal; "Sem base para %" when
`variationPercent` is null). A positive variation reads in the success tone and
a negative one in the error tone, always with a sign, so the meaning never
rests on colour alone. The tiles live in the feature.

### D4. Tables with `DataTable`

Revenue by seller, by state, and the overdue customers use the shared
`DataTable`, which already renders a v2 table on a wide screen and labelled
glass cards on a phone. The order is the API's (largest revenue first; most
days late first): the page does not re-sort.

### D5. Overdue customers: seller options and the link

The seller filter options come from the unfiltered overdue list (the sellers
who have overdue customers), with "Todos" first; a filtered request goes to the
API with `sellerCode`. The customer name is a link to `/clientes/:code`, so it
is a real link (open in a new tab, keyboard Enter). The overdue list does not
depend on the week, so changing the week does not refetch it.

- Alternative: options from the week's `bySeller`. Rejected: a seller with
  overdue customers but no revenue in the week would be missing.

### D6. Two independent queries and errors per block

The revenue and the overdue list are separate queries keyed by session and
their inputs (week; seller). A failure shows the design-system `Alert` with
"Tentar de novo" in the affected block only; a 403 from either of the two
requests shows "Você não tem acesso a esta página" for the whole page. `lastSyncAt` is parsed with
`parseAbsolute` and shown with `formatRecifeDateTime`; civil dates are split,
never parsed as instants.

## Risks / Trade-offs

- [The current week depends on the browser clock] → "today in Recife" is
  computed with the `America/Recife` time zone; the API still decides the week's
  contents, so a wrong clock only affects the disabled state of "Próxima
  semana".
- [Seller options miss sellers without overdue customers] → intended: the
  filter only narrows the overdue list (D5).
- [Tests of other screens open `/painel` (sign-in home, truck transition, the v2
  screens e2e) without answering the dashboard routes] → default answers for
  the two routes in the shared MSW handlers and in the v2 screens e2e, so they
  render the dashboard instead of its error state.

## Migration Plan

Front-end only. Rollback: revert the pull request; `/painel` returns to the
under-construction page.
