---
change_id: f12-history-load-report
date: 2026-12-07
status: in-progress
owners: [thiagoac07]
tags: [f12, us-012, rn-16, history-load, admin]
related_adrs: [ADR-0003]
openspec_change: openspec/changes/f12-history-load-report/
---

# Carga do histórico for the administrator

## Objective

The backend change `f12-history-load-report` exposes the history load record
(F11) to the administrator, but the portal had no page for it. Task #32 (F12,
US-012, Should) adds "Carga do histórico": per spreadsheet, what was read,
loaded, corrected, discarded, and left pending, by kind of problem, and each
issue with its row, reason, and original value.

## Change made

- New feature `src/features/history-load/`: Zod types of both answers, the API
  calls with the injected `ApiClient`, query options keyed by session and every
  filter, treatment labels, and three components:
  - `FileBlock`: the latest run's date, the five counts, and the problems by
    kind, each with "Ver" to filter the list;
  - `IssueList`: one list that reads as rows on a wide screen and as cards on a
    phone, with "Anterior", "Página N de M", "Próxima", and the issue dialog;
  - `HistoryLoadPage`: the blocks, the filters (Arquivo, Tratamento, Motivo),
    and the loading, error with "Tentar de novo", not-run, and no-access states.
- `src/app/routes/history-load-routes.tsx`: `/admin/carga` keeps the filters in
  the address (`?arquivo=&tratamento=&motivo=&pagina=`).
- `role-access.ts`: a protected page `history-load` for `ADMIN` only;
  `router.tsx` and `portal-menu.tsx`: the route and the menu item "Carga do
  histórico". A menu link whose path prefixes another item's (`/admin`) now
  matches exactly, so only the current item is marked.

## Resulting behavior

- The administrator has "Carga do histórico" in the menu; it opens one block per
  file with Lidas, Carregadas, Corrigidas, Descartadas, and Pendentes, the date
  of the latest load in Recife time, and the problems by kind in Portuguese with
  their count and treatment (Pendente, Descartada, Corrigida).
- "Ver" on a problem filters the list by its file, treatment, and reason.
- The list shows pending issues first, 50 per page; the filters survive a
  reload. "Abrir" shows "Linha N de arquivo" with the reason, the treatment, the
  "Valor original", and the "Valor corrigido" ("Não registrado" when empty).
- Without a load: "A carga do histórico ainda não rodou" and the command
  `pnpm load:history`.
- A manager or seller, or an API answer of 403: "Você não tem acesso a esta
  página".
- At 390 px there is no horizontal scrolling and the lists are cards; each
  issue card labels its fields (Arquivo, Linha, Motivo, Tratamento), and "Ver"
  is a 44 px design-system button. From 768 px the labels are for screen
  readers only and the issues read as rows.
- The date of the latest load uses the shared Recife helpers
  (`parseAbsolute`, `formatRecifeDateTime`).
- After the date, the result of that run in Portuguese: "Concluída",
  "Falhou", or "Em andamento" (never the API code).

## Impact

- **Routes and navigation:** new route `/admin/carga` and menu item for the
  administrator. `/admin` (Administração, #28) is unchanged, except that its menu
  link is no longer marked current on `/admin/carga`.
- **API:** reads the two routes of the backend pull request of this task, which
  must merge first.
- **Existing tests:** the role table test lists the new page, and the menu test
  of F04 expects "Administração" and "Carga do histórico" for the administrator.
- **#28 (web PR #17)** also edits the administrator's menu; a merge conflict in
  `portal-menu.tsx` is possible and is left to the manager.
- No new dependency or environment variable.

## Validations executed

All on 2026-12-07, Windows, Node 26 (`NODE_OPTIONS=--no-experimental-webstorage`).

| Phase    | Command                                                        | Result                                                                                 |
| -------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Red      | `pnpm exec vitest run src/app/history-load-report.test.tsx`    | `Tests 12 failed (12)`: `/admin/carga` did not exist                                   |
| Red      | `pnpm exec playwright test e2e/history-load-report.spec.ts`    | `5 failed`                                                                             |
| Green    | the two commands above; `pnpm verify`                          | `Tests 12 passed`; `5 passed`; `Tests 626 passed (626)`, `Totals: 14 passed, 0 failed` |
| Refactor | `pnpm verify`; the e2e file                                    | `Tests 626 passed (626)`; `5 passed`                                                   |
| Captures | screenshots at 390, 768, 1280 px                               | two defects found (menu marked twice, counts overlapping at 1280 px), see notes        |
| Fix      | one Vitest test and one e2e assertion first, then the fix      | `Tests 1 failed \| 12 passed (13)` and `1 failed`, then `Tests 68 passed`, `5 passed`  |
| Gates    | `pnpm format:check`                                            | `All matched files use Prettier code style!`                                           |
| Gates    | `pnpm verify`                                                  | exit 0: `Tests 627 passed (627)`, `Totals: 14 passed, 0 failed (14 items)`             |
| Gates    | `pnpm test:coverage`                                           | statements 95.01 %, branches 91.98 %, functions 96.93 %, lines 96.03 %                 |
| Gates    | `pnpm build`                                                   | exit 0                                                                                 |
| Gates    | `pnpm test:e2e`                                                | `99 passed (1.7m)`                                                                     |
| Spec     | `pnpm exec openspec validate f12-history-load-report --strict` | `Change 'f12-history-load-report' is valid`                                            |

### Review fixes (`citi-review-change`, 2026-12-07)

The review after the pull request was opened found the date parsed with a
local formatter instead of the shared helpers (`AGENTS.md` §Conventions), four
behaviors with tests but no scenario (failed request, no match, only the
current menu item, counts never overlapping), and the issue cards and "Ver"
outside `DESIGN.md` (no labels at 390 px, a 20 px control). The spec gained the
scenarios; the code got labelled cards, the `Button` for "Ver", and the shared
date helpers.

| Phase    | Command                                                                | Result                                                                                                                               |
| -------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Spec     | `pnpm exec openspec validate f12-history-load-report --strict`         | `Change 'f12-history-load-report' is valid`                                                                                          |
| Red      | `pnpm exec vitest run src/app/history-load-report.test.tsx`            | `Tests 1 failed \| 13 passed (14)`: `Unable to find an accessible element with the role "term"`                                      |
| Red      | `pnpm exec playwright test e2e/history-load-report.spec.ts -g "44 px"` | `1 failed`: the label "Arquivo" not found; after the labels, `Expected: >= 44` `Received: 20`                                        |
| Green    | the two commands above (whole e2e file)                                | `Tests 14 passed (14)`; `6 passed`                                                                                                   |
| Refactor | `pnpm typecheck`; the two files                                        | exit 0; `Tests 14 passed (14)`; `6 passed`                                                                                           |
| Gates    | `pnpm format:check`                                                    | first run flagged `file-block.tsx`; after Prettier on that file, `All matched files use Prettier code style!`                        |
| Gates    | `pnpm verify`                                                          | typecheck and lint clean; one unrelated test timed out at 5 s per run (`auth-flow`, then `commercial-workspace`), each passing alone |
| Gates    | `pnpm exec vitest run --maxWorkers=2`                                  | `Tests 628 passed (628)`; `spec:validate` `Totals: 14 passed, 0 failed`; `skills:check` exit 0                                       |
| Gates    | `pnpm exec vitest run --coverage --maxWorkers=2`                       | `Tests 628 passed (628)`; statements 95 %, branches 92.07 %, functions 96.93 %, lines 96.02 %                                        |
| Gates    | `pnpm build`                                                           | exit 0                                                                                                                               |
| Gates    | `pnpm test:e2e`                                                        | `100 passed (2.3m)`                                                                                                                  |

The screenshots were taken again after the fixes.

While preparing the pull request body, two of the new scenarios turned out
only partly tested: nothing asserted "Nenhum problema com esses filtros", and
"A request fails" was tested for the report but not for the issue list. Two
Vitest tests were added; they passed at once, because the behavior already
existed: `pnpm exec vitest run src/app/history-load-report.test.tsx`
`Tests 16 passed (16)`; then `pnpm format:check` clean, `pnpm typecheck` and
`pnpm lint` exit 0, and `pnpm exec vitest run --maxWorkers=2`
`Tests 630 passed (630)`.

Screenshots with a simulated API and fictional data, in
`docs/changes/assets/f12-history-load-report/`: the page at 390, 768, and
1280 px, the issue dialog, the not-run state, and the manager without access.

Not tested: the page against the real backend routes (the backend pull request
is not merged); Safari and Firefox; a screen reader.

### PM review fixes (2026-12-08)

The PM review found the block showing the API code of a run that did not
succeed (`(FAILURE)`, `(RUNNING)`) and nothing for a successful one, while the
spec asks for the result. The spec now names the three Portuguese labels, with
a scenario; `main` was merged into the branch without conflict.

| Phase | Command                                                                                                         | Result                                                                                         |
| ----- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Red   | `pnpm exec vitest run src/app/history-load-report.test.tsx`                                                     | `Tests 1 failed \| 16 passed (17)`: "shows the result of each file's latest run in Portuguese" |
| Green | the same command                                                                                                | `Tests 17 passed (17)`                                                                         |
| Gates | `pnpm format:check`                                                                                             | `All matched files use Prettier code style!`                                                   |
| Gates | `pnpm typecheck`, `pnpm lint`, `pnpm exec vitest run --maxWorkers=2`, `pnpm spec:validate`, `pnpm skills:check` | exit 0; `Tests 631 passed (631)`; `Totals: 14 passed, 0 failed`                                |
| Gates | `pnpm build`                                                                                                    | exit 0                                                                                         |
| Gates | `pnpm exec playwright test e2e/history-load-report.spec.ts`                                                     | `6 passed`                                                                                     |

## Related artifacts

- Task: `docs/tasks/history-load-report/task.md`
- Proposal: `openspec/changes/f12-history-load-report/proposal.md`
- Specification: `openspec/changes/f12-history-load-report/specs/history-load-report/spec.md`
- Design: `openspec/changes/f12-history-load-report/design.md`
- Tasks: `openspec/changes/f12-history-load-report/tasks.md`
- Backend change: `f12-history-load-report` (backend repository)
- ADR: Not applicable. A read-only page in a new feature, built with the
  existing components, route guard, and API client; no dependency, boundary, or
  durable rule changes. Related: ADR 0003 (Midnight Radiance 2).

## Usage

The administrator opens "Carga do histórico" in the menu. The load itself still
runs in the backend with `pnpm load:history`.

## Implementation notes

- The issue and problem lists are one list each, not `DataTable`, because
  `DataTable` renders a table and cards at once and would repeat each "Abrir"
  button.
- The captures found two defects the tests did not: the `/admin` link was also
  marked current on `/admin/carga`, and the five counts overlapped inside a
  third-width block at 1280 px. Both got a failing test first.
