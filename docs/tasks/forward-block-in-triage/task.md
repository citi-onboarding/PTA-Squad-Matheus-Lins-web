---
title: Forward block in the triage detail of an OTHER document
date: 2026-12-10
owners: [thiagoac07]
tags: [f24, us-024, rn-08, documents, sprint-3]
related_specs:
  [
    openspec/changes/f24-forward-block-in-triage/specs/document-forwarding/spec.md,
  ]
related_adrs: []
---

# Forward block in the triage detail of an OTHER document

Continuation of task #41 (F24, US-024), open as task 5.5 of the web change
`f24-document-forward`. That task built `ForwardBlock` but could not show it:
the triage detail (#20) arrived with web PR #21, merged into `develop` on
2026-12-10 (`3397eb4`). The user asked for this continuation on 2026-12-10.

## Objective

The uploader or the manager forwards an out-of-standard (OTHER) document to
finance or the manager from its triage detail. Today the block exists but no
screen shows it, so nothing can be forwarded from the portal.

## Scope

### Included

- The triage detail of an OTHER document shows `ForwardBlock` (summary,
  suggested destination, note, "Encaminhar"), with `key={documentId}`.
- After a forward or a conflict, the detail is read again.
- The block in the Playwright + axe test at 390 px by keyboard.

### Out of scope / Non-goals

- Changing the forward rules, the inbox, or the backend.
- Forwarding ORDER or CONTRACT documents.

## Rules and contract

| Item       | Definition                                                                                                     |
| ---------- | -------------------------------------------------------------------------------------------------------------- |
| Fields     | `other` of `GET /documents/:id` (summary, suggestion, forwarded), validated by `document-forwarding`'s schema. |
| Uniqueness | Not applicable                                                                                                 |
| Listing    | Not applicable                                                                                                 |
| Update     | `POST /documents/:id/forward` as built in #41.                                                                 |
| Deletion   | Not applicable                                                                                                 |
| Errors     | As in #41 (409 already forwarded reads the document again).                                                    |

## Acceptance criteria

- [ ] Given an OTHER document in the triage detail, then the forward block shows
      its summary and the suggested destination preselected.
- [ ] Given the block, when the person forwards it, then the detail shows to
      whom, by whom, and when.
- [ ] Given an ORDER or CONTRACT document, then no forward block is shown.
- [ ] Given 390 px and keyboard, then the block works without horizontal scroll
      and without axe violations.

## Technical constraints

- `document-triage` does not import `document-forwarding`: `src/app` composes
  the block into the detail (slot), as in task #44.
- No new dependency; v2 components.

## Context and references

- Web change `f24-document-forward` task 5.5 and its review M1 (2026-12-09).
- Web PR #21 (triage detail), merged into `develop`.

## Pending decisions

None.
