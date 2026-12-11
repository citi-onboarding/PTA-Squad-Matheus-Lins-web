## Context

`f13-commercial-dashboard` design D2 chose a native `<input type="date">` for
"Escolher semana". Its display and typing order come from the browser's
language, not from the page's `lang="pt-BR"`, and no attribute changes that.
The address and the API take the week as a civil date `YYYY-MM-DD`
(`isCivilDate`, `mondayOf` in `dashboard-view.ts`). The shared `Input` already
offers a text type, a placeholder, `inputMode="numeric"`, `maxLength`, and an
error message.

## Goals / Non-Goals

**Goals:** a week field that reads dd/mm/yyyy in every browser; keep the
week helpers, the address, and the API untouched.

**Non-Goals:** a calendar pop-up; a shared date-field component for other
screens (no other screen takes a date today).

## Decisions

### D1. A text field with a dd/mm/yyyy mask (replaces f13 D2's native field)

"Escolher semana" becomes the shared `Input` with `type="text"`,
`inputMode="numeric"`, placeholder "dd/mm/aaaa", and `maxLength` 10. Each
change keeps only the digits (at most 8) and writes them back as `dd`,
`dd/mm`, `dd/mm/yyyy` (`maskBrazilianDate`). Once the text is complete,
`parseBrazilianDate` turns `02/12/2026` into the civil date `2026-12-02`, or
`null` for a date that does not exist; the existing `isCivilDate` does the
calendar check. A valid date up to today goes to `onWeek`, as before.

Alternatives rejected:

- Keep the native field and set `lang`: browsers ignore it for date fields.
- A calendar library (e.g. a day picker): a new dependency and a larger
  component for one field; the task owner chose no calendar.
- Keep the native field and show the chosen date as text next to it: the
  field itself would still read mm/dd/yyyy.

### D2. Errors only for a complete date

A partial date shows nothing, so typing is never interrupted (it replaces the
f13 rule "take the date once the year has four digits"). A complete date that
does not exist shows "Data inválida."; one after today shows "Escolha uma data
até hoje.". The week on screen stays in both cases. The `max` attribute goes
away: it only applies to native date fields.

### D3. The field follows the chosen day

As in f13, a week chosen by a button or the address resets the draft, now
written with `formatCivilDate` (dd/mm/yyyy), without remounting the field, so
the focus stays.

## Risks / Trade-offs

- [No calendar pop-up] → the buttons still move week by week, and typing is
  faster by keyboard; a pop-up can come later without changing the spec.
- [Pasting "2/12/2026" or other shapes] → only the digits are kept, so a
  pasted date in another shape may need retyping; the error message makes it
  visible.
