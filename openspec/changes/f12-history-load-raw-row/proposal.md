## Why

US-012 asks that an administrator opening an issue sees the original row and
the reason. The #32 dialog shows only the field value. Task #33 (F12, US-012,
RN-16): the backend now returns the raw row, and the dialog shows it.

## What Changes

- The issue type gains `rawRow` (string or null).
- The issue dialog shows "Linha original" with `rawRow` when it exists, and
  keeps "Valor original" otherwise.
- Not included: resolving issues; changes to filters, pages or the report.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `history-load-report`: an issue shows its original row when the load kept
  it. Added as a new requirement, because the #32 requirements are not
  archived yet.

## Impact

- **Components:** the issue dialog of `/admin/carga`.
- **API:** consumes `rawRow` of `GET /history-load/issues` (backend change
  `f12-history-load-raw-row`, which must ship first).
- **Security:** administrator only, as the page.
