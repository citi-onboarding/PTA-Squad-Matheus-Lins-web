## Context

The order detail (`order-tracking`, #10) shows the status badge and the history
(actor, time, note) and gets `canEdit` from the API. The builder (`order-draft`,
F05) edits `DRAFT`/`CREDIT_BLOCKED` orders. Dialogs use the v2 `Modal` and
`Textarea` (as "Marcar aviso como tratado", F22). Statuses map to labels in
`order-tracking-view.ts`.

## Goals / Non-Goals

**Goals:** one dialog and one mutation used by both screens; no new detail
fields (the history already carries who, when, and the reason).

**Non-Goals:** reopening, finance statuses' labels (#35).

## Decisions

### D1. One `CancelOrderDialog` in `order-draft`

`order-draft` owns order changes, so it holds `cancelOrder` (API), the mutation
(invalidates the order, its history, and the listing), and the dialog. The
detail page lives in `order-tracking`, which may not import `order-draft`
(feature isolation), so `src/app` passes the button into the detail page as a
slot, the same way other cross-feature compositions are wired. After success
both screens navigate to the order detail.

Rejected: a dialog per feature (duplicated text and limits); moving the dialog
to `src/shared` (it is order-specific).

### D2. The reason is sent only when filled

The trimmed reason goes as `reason` when not empty; otherwise the body is `{}`.
The 500-character limit is checked in the dialog, as the API answers 400.

### D3. "Cancelado" is neutral

The status mapping adds `CANCELLED: { label: "Cancelado", tone: "neutral" }`
and DESIGN.md's order table gains the row; the filter lists it last.

## Risks / Trade-offs

- [Backend not yet deployed] → the button only appears with the backend's
  `CANCELLED` contract; until then a 404/409 shows the dialog's error message.
