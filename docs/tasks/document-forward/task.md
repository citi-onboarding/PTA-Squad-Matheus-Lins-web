---
title: Out-of-standard documents - forward block and inbox page (F24)
date: 2026-12-09
owners: [thiagoac07]
tags: [F24, US-024, RN-08, documents]
related_specs:
  - openspec/changes/f24-document-forward/specs/document-forwarding/spec.md
related_adrs: [ADR-0001, ADR-0002]
---

# Out-of-standard documents - forward block and inbox page (F24)

Task #41 of the Sprint 3 release guide (F24, US-024, Should), due 2026-12-11.
Paired with the backend task `f24-document-forward`.

## Objective

When the triage classifies a PDF as OTHER, the person who uploaded it sees a
summary and a suggested destination, can switch between Financeiro and
Gerente, add a note and forward it. Finance and the manager get a
"Documentos recebidos" page with what was forwarded to them.

## Scope

### Included

- A forward block component for an OTHER document: summary, the suggested
  destination preselected, a choice between Financeiro and Gerente, an
  optional note, "Encaminhar"; after the forward, "Encaminhado para X por Y em
  Z". Built and tested on its own.
- The page `/documentos/recebidos` and its menu item, for finance and the
  manager only.
- The API functions, types, queries and MSW handlers for
  `GET /documents/inbox` and `POST /documents/:id/forward`.

### Out of scope / Non-goals

- Fitting the block into the #20 triage detail: it waits for web PR #21 and
  is a small follow-up change.
- Resolving or answering a document from the inbox; forwarding orders or
  contracts.
- A link from the inbox to the document detail (finance cannot open it).

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | The backend contract: `other { summary, suggestion { to, reason } \| null, forwarded { to, byName, at } \| null }`; forward `{ to, note? }` → 201 `{ to, byName, at }`; inbox items `{ id, fileName, summary, forwardedByName, forwardedAt, note }`. |
| Uniqueness | Not applicable in the web: the API answers 409 for a second forward.                                                                                                                                                                                 |
| Listing    | The inbox as the API orders it (newest first). Empty state "Nenhum documento recebido".                                                                                                                                                              |
| Update     | Not applicable.                                                                                                                                                                                                                                      |
| Deletion   | Not applicable.                                                                                                                                                                                                                                      |
| Errors     | 409 shows that the document was already forwarded and refreshes it; other failures show an error with retry; sellers and administrators see "Você não tem acesso a esta página".                                                                     |

## Acceptance criteria

- [ ] Given an OTHER document with a suggestion, when the block shows, then
      the summary is visible and the suggested destination is preselected.
- [ ] Given the block, when the person switches to Gerente and forwards, then
      the request goes with `to: MANAGER` and the block shows "Encaminhado
      para Gerente por [nome] em [data]".
- [ ] Given a forwarded document, then the block shows to whom, by whom and
      when, without the form; given the API answers 409, then the message says
      it was already forwarded.
- [ ] Given finance or the manager, when they open "Documentos recebidos",
      then the items show file, summary, who forwarded, when and the note;
      empty shows the empty state.
- [ ] Given a seller or an administrator, then the menu has no item and the
      page shows "Você não tem acesso a esta página".
- [ ] At 390 px with the keyboard only, the block and the page work without
      horizontal scrolling (Playwright + axe).

## Technical constraints

- v2 components (Alert, Textarea, DataTable, Toast); the #20 PDF viewer is
  reused only when the block is fitted in the detail.
- Features do not import other features; the app layer passes session data.
- Dates through `src/shared/lib/datetime.ts`.
- No new dependency.

## Context and references

- PRD: US-024.
- Backend change `f24-document-forward` (the contract).
- Web PR #21 (#20 triage screen, open).

## Pending decisions

None. Decided by the task owner on 2026-12-09: the block is built and tested
now, and fitting it into the triage detail waits for web PR #21.
