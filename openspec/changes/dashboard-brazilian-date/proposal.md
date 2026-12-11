## Why

Every date the portal shows reads dd/mm/yyyy, except the dashboard's
"Escolher semana" field (F13, US-013). It is the browser's native date field,
whose format follows the browser's language: in an English browser it shows
and takes mm/dd/yyyy, so 12/07/2026 means 7 December. The client's users read
dates as dd/mm/yyyy, and a manager who types 07/12/2026 there gets the wrong
week.

## What Changes

- "Escolher semana" always shows and takes dd/mm/yyyy, whatever the browser's
  language: the slashes are put in as the digits are typed.
- A complete date that does not exist, or that is after today in Recife, shows
  a message under the field and keeps the week on screen.
- A week chosen by the buttons or the address shows its day in the field as
  dd/mm/yyyy.
- The calendar pop-up of the native field goes away (decided by the task owner
  on 2026-12-09: the native one follows the browser's language too).

Out of scope:

- The page address and the API keep the week as `YYYY-MM-DD`
  (`/painel?semana=2026-11-30`), so saved links keep working.
- Other screens: they already show dd/mm/yyyy.
- New dependencies.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dashboard`: "Choosing another week" — the date is typed and shown as
  dd/mm/yyyy, and an impossible or future date is refused with a message.

## Impact

- Business: the manager and finance pick the week they mean, in the format
  they read (US-013).
- Security: none; the field only chooses which week to ask for.
- API contract: unchanged (`GET /dashboard/weekly-revenue?week=YYYY-MM-DD`).
- Code: `src/features/dashboard` (week navigation and week helpers), its
  Vitest and Playwright tests.
- Depends on `f13-commercial-dashboard`, which introduces `dashboard`; archive
  this change after it.
