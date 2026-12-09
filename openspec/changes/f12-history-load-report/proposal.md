## Why

The backend change `f12-history-load-report` exposes the history load record
(F11) to the administrator, but the portal has no page for it. US-012 asks the
administrator to see, per spreadsheet, what was read, loaded, corrected,
discarded, and left pending, by kind of problem, and to open each issue (task
#32, F12, Should).

## What Changes

- New page `/admin/carga` ("Carga do histórico") for the administrator, with an
  item in the administrator's menu, built with the Midnight Radiance 2
  components.
- One block per file with the counts, the latest run, and the problems by kind;
  the issue list with filters in the page address and 50 per page; an issue
  dialog with its row, reason, and original and corrected values.
- The empty state "A carga do histórico ainda não rodou" with how to run it.

Non-goals: running the load, fixing an issue, exporting, the rest of the
administration area (#28), any backend change.

## Capabilities

### New Capabilities

- `history-load-report`: the administrator's page that reads the history load
  report.

### Modified Capabilities

None.

## Impact

- **Routes and navigation:** new route `/admin/carga`; a menu item for the
  administrator. The `/admin` page of #28 is untouched.
- **API:** reads `GET /history-load/report` and `GET /history-load/issues`
  (backend pull request of the same task, which must merge first).
- **Security:** administrator only in the page and in the API (RN-16).
- **Dependencies:** none.
