---
title: Finance opens the PDF of documents forwarded to it - portal screen
date: 2026-12-10
owners: [thiagoac07]
tags: [f24, us-024, rn-19, documents, sprint-3]
related_specs:
  [openspec/changes/f24-finance-document-pdf/specs/document-forwarding/spec.md]
related_adrs: []
---

# Finance opens the PDF of documents forwarded to it - portal screen

Task #44 of the Sprint 3 release guide (F24, US-024, Should), due 2026-12-11,
continuation of #41. Web part. Paired with the backend change
`f24-finance-document-file` (finance reads `GET /documents/:id/file` of a
document forwarded to FINANCE). Uses the triage PDF viewer (#20) and `requestBlob` from web PR #21, which the
manager authorized to fix and merge on 2026-12-10 (merged into `develop` as
`3397eb4`); this branch starts from `develop` after that merge.

## Objective

Finance opens the original PDF of a document forwarded to it, to handle a
charge or a payment slip, without asking whoever forwarded it for the file
(US-024).

## Scope

### Included

- "Abrir PDF" on each item of Documentos recebidos, showing the triage PDF
  viewer (#20) under the item; "Fechar PDF" hides it.

### Out of scope / Non-goals

- Changing the manager's access or the triage screens.
- Editing, confirming, or forwarding again by finance.
- Any change to web PR #21.

## Rules and contract

| Item       | Definition                                                                                            |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| Fields     | Not applicable                                                                                        |
| Uniqueness | Not applicable                                                                                        |
| Listing    | Documentos recebidos is unchanged apart from the button.                                              |
| Update     | Not applicable                                                                                        |
| Deletion   | Not applicable                                                                                        |
| Errors     | A failed PDF shows the viewer's "Não foi possível carregar o PDF." (backend 404 for other documents). |

## Acceptance criteria

- [ ] Given a document forwarded to FINANCE, when finance chooses "Abrir PDF" in
      Documentos recebidos, then the PDF opens.
- [ ] Given a seller, then they still have no access to Documentos recebidos.
- [ ] Given 390 px and keyboard, then the button works and the PDF opens without
      horizontal page scroll.

## Technical constraints

- v2 components and the #20 viewer, no new library.
- `document-forwarding` must not import `document-triage`: `src/app` composes
  the viewer into the page.
- Screen test with the API simulated and a Playwright + axe test.

## Context and references

- PRD: US-024, RN-19. PM decision of 2026-12-10 (continuation of #41).
- Backend change `f24-finance-document-file`; web PR #21 (viewer).

## Pending decisions

None.
