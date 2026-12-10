## Context

`DocumentDetailPage` (`document-triage`, web PR #21) parses `GET /documents/:id`
with its own schema, which drops the `other` field the backend added in #41.
`ForwardBlock` (`document-forwarding`, #41) needs `other` (summary, suggestion,
forwarded) and calls `onForwarded` after a forward or a conflict. Features may
not import each other; `src/app` composes them (as in task #44).

## Goals / Non-Goals

**Goals:** show the block in the detail of an OTHER document without either
feature importing the other, keeping `other` validated by the feature that
owns it.

**Non-Goals:** new forward rules; changing the triage layout beyond the block.

## Decisions

### D1. Triage keeps `other` unparsed; forwarding validates it

The triage detail schema keeps `other` as `unknown` (nullable, optional) and
documents that `document-forwarding` owns its shape. `src/app` parses it with
`otherDocumentSchema` before rendering the block; a mismatch renders nothing.
Rejected: copying the `other` schema into `document-triage` (two owners of one
contract); a second request for the same document in `document-forwarding`.

### D2. The detail offers a slot for OTHER documents

`DocumentDetailPage` takes `otherAction?: (document: { id: number; other:
unknown }, refresh: () => void) => ReactNode`, rendered for a DONE OTHER
document in place of the customer and notes blocks. `refresh` re-reads the
detail. `src/app/routes/triage-routes.tsx` passes the composition with
`key={id}` so a new document resets the chosen destination (review M1 of #41).

## Risks / Trade-offs

- [`other` changes shape in the backend] → the forwarding schema fails and the
  block is not shown; covered by the screen test.
