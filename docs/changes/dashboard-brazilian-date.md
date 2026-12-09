---
change_id: dashboard-brazilian-date
date: 2026-12-09
status: in-progress
owners: [thiagoac07]
tags: [f13, us-013, dashboard, bugfix, dates]
related_adrs: []
openspec_change: openspec/changes/dashboard-brazilian-date/
---

# Brazilian date entry on the commercial dashboard

## Objective

The dashboard's "Escolher semana" field was the browser's native date field,
whose format follows the browser's language: in an English browser it read and
took mm/dd/yyyy, so typing 07/12/2026 picked 12 July. Every other date in the
portal already reads dd/mm/yyyy; this change makes the week field do the same.

## Change made

- `WeekNavigation` uses the shared `Input` as a text field (placeholder
  "dd/mm/aaaa", numeric keyboard, at most 10 characters) instead of
  `type="date"`. It shows the chosen day with `formatCivilDate` and derives its
  error message from the draft.
- `dashboard-view.ts` gains `maskBrazilianDate` (keeps up to 8 digits and puts
  in the slashes) and `parseBrazilianDate` (`02/12/2026` → `2026-12-02`, or
  `null` for a date that does not exist, through the existing `isCivilDate`).
- The shared `Input` loses the `"date"` type and the `max` prop, which only the
  week field used.
- This replaces design D2 of `f13-commercial-dashboard` (native field) and its
  "year with four digits" rule.

## Resulting behavior

- Typing 02122026 shows 02/12/2026 and the week of 30/11/2026 to 06/12/2026,
  in any browser language.
- A partial date asks for no week and shows no message.
- 31/02/2026 shows "Data inválida."; a date after today in Recife shows
  "Escolha uma data até hoje."; the week on screen stays in both cases.
- A week chosen by "Semana anterior", "Próxima semana", or the address shows
  its day in the field as dd/mm/yyyy.
- No calendar pop-up (decided by the task owner: the native one follows the
  browser's language too).

## Impact

- Screens: only `/painel`. No other screen took a date.
- API contract and address: unchanged (`week=YYYY-MM-DD`,
  `/painel?semana=YYYY-MM-DD`), so saved links keep working.
- Shared component: `Input` no longer accepts `type="date"` or `max`; nothing
  else used them.
- No new dependency, environment variable, or route.

## Validations executed

- `npx vitest run src/app/commercial-dashboard.test.tsx` before the code (Red):
  6 failed on their assertions (field value, "Data inválida.", "Escolha uma data
  até hoje."), 4 passed.
- Same command after the code (Green and Refactor): `Tests 28 passed (28)`.
- `pnpm format:check`: "All matched files use Prettier code style!".
- `pnpm verify` in one run: 2 unrelated tests timed out on the busy Windows
  machine (F01 sign-in, F14 overdue retry). Its steps run separately:
  `pnpm typecheck` and `pnpm lint` clean; `pnpm test --maxWorkers=2`
  `Test Files 61 passed (61)`, `Tests 706 passed (706)`; `pnpm spec:validate`
  `Totals: 17 passed, 0 failed (17 items)`; `pnpm skills:check` passed.
- `pnpm test:coverage --maxWorkers=2`: 706 passed; all files 94.52% statements,
  92.36% branches.
- `pnpm build`: built.
- `npx playwright test e2e/commercial-dashboard.spec.ts`: `5 passed` (390, 768,
  1280 px with axe; keyboard path typing 07122026 in an en-US browser). The
  other e2e files were not run locally; the change does not touch them.
- `openspec validate dashboard-brazilian-date --strict`: valid.
- Real browser (Chromium, locale en-US, 390 px, keyboard only) against the
  local API on `main` with the development ERP data: the field loaded
  09/12/2026; 02122026 → 02/12/2026 and "Semana de 30/11/2026 a 06/12/2026";
  31022026 → "Data inválida."; 31122026 → "Escolha uma data até hoje.";
  0212 → 02/12 with no message; "Semana anterior" → 23/11/2026; no horizontal
  scrolling. Screenshots: [typed](assets/dashboard-brazilian-date/week-typed-390.png),
  [invalid](assets/dashboard-brazilian-date/week-invalid-390.png).

## Related artifacts

- Proposal: [proposal.md](../../openspec/changes/dashboard-brazilian-date/proposal.md)
- Spec: [specs/dashboard/spec.md](../../openspec/changes/dashboard-brazilian-date/specs/dashboard/spec.md)
- Design: [design.md](../../openspec/changes/dashboard-brazilian-date/design.md)
- Tasks: [tasks.md](../../openspec/changes/dashboard-brazilian-date/tasks.md)
- Previous change: [f13-commercial-dashboard](f13-commercial-dashboard.md)
- ADR: Not applicable. The change replaces one field on one screen with a
  text field; it is local and reversible, adds no dependency, and changes no
  API, address, or data contract, so no trigger in `docs/adr/README.md` fires.

## Usage

Open `/painel` as manager or finance and type a date in "Escolher semana"
(digits only; the slashes go in by themselves).

## Implementation notes

- Archive this change after `f13-commercial-dashboard`: its delta modifies the
  "Choosing another week" requirement that f13 introduces.
- A date pasted in another shape (for example `2/12/2026`) keeps only its digits
  and may need retyping; the message makes that visible.
