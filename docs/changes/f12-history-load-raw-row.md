---
change_id: f12-history-load-raw-row
date: 2026-12-09
status: in-progress
owners: [thiagoac07]
tags: [F12, US-012, RN-16, history-load]
related_adrs: []
openspec_change: openspec/changes/f12-history-load-raw-row/
---

# Carga do histórico shows the original row of each issue

## Objective

US-012: opening an issue shows the original row and the reason. The backend
now returns `rawRow` (task #33); the issue dialog of `/admin/carga` shows it.

## Change made

- `types/history-load.ts`: the issue schema gains `rawRow` (string or null).
- `components/issue-list.tsx`: the dialog shows "Linha original" with `rawRow`
  when it is set, and "Valor original" otherwise. The dialog fields use
  `wrap-anywhere`, so a long line without spaces wraps inside the dialog.

## Resulting behavior

- A pending issue with its row shows "Linha original" with the whole row, for
  example `894010;C9999;40480;3/3;100,00;02/01/2025;01/04/2025;;Em aberto`,
  and the reason "Cliente não está no ERP".
- An issue stored without its row keeps showing "Valor original".
- At 390 px the long row wraps inside the dialog; keyboard only; no axe
  violation.

## Impact

- **Components:** the issue dialog only.
- **API:** consumes `rawRow` from backend change `f12-history-load-raw-row`,
  which must ship first.

## Validations executed

All on 2026-12-09, Windows, Node 26 with
`NODE_OPTIONS=--no-experimental-webstorage`; Vitest with `--maxWorkers=2`.

| Gate                                                            | Result                                                                                                  |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                             | `All matched files use Prettier code style!`                                                            |
| `pnpm verify` (parts, Vitest with `--maxWorkers=2`)             | typecheck and lint clean; `Tests 723 passed (723)`; OpenSpec `Totals: 19 passed, 0 failed`; skills pass |
| `pnpm build`                                                    | exit 0                                                                                                  |
| `pnpm exec vitest run --coverage --maxWorkers=2`                | `Tests 723 passed (723)`; all files 95.93% lines                                                        |
| `pnpm test:e2e`                                                 | `114 passed`, `2 skipped`                                                                               |
| `pnpm exec openspec validate f12-history-load-raw-row --strict` | `Change 'f12-history-load-raw-row' is valid`                                                            |

TDD evidence:
[red](../../openspec/changes/f12-history-load-raw-row/red-evidence.md),
[green](../../openspec/changes/f12-history-load-raw-row/green-evidence.md)
(including the layout cycle found in the browser check),
[refactor](../../openspec/changes/f12-history-load-raw-row/refactor-evidence.md).

Browser check against the local API of the paired backend branch, fictional
data: at 390 px with the keyboard only the original row first was cut at the
dialog edge; after the Red/Green cycle it wraps whole. Overflow 0 and no axe
violation at 390 and 1280 px.

![Original row at 390 px](assets/f12-history-load-raw-row/issue-original-row-390.png)
![Original row at 1280 px](assets/f12-history-load-raw-row/issue-original-row-1280.png)
![Issue without a row at 390 px](assets/f12-history-load-raw-row/issue-without-row-390.png)

## Related artifacts

- Task: [docs/tasks/history-load-raw-row/task.md](../tasks/history-load-raw-row/task.md)
- Proposal: [proposal.md](../../openspec/changes/f12-history-load-raw-row/proposal.md)
- Specification: [history-load-report](../../openspec/changes/f12-history-load-raw-row/specs/history-load-report/spec.md)
- Design: Not applicable.
- Tasks: [tasks.md](../../openspec/changes/f12-history-load-raw-row/tasks.md)
- ADR: Not applicable. A field and a condition in one dialog, reversible, no
  dependency or design-system change.

## Usage

The administrator opens an issue in "Pendências e problemas" of
`/admin/carga`.

## Implementation notes

Not applicable.
