---
change_id: f24-finance-document-pdf
date: 2026-12-10
status: in-progress
owners: [thiagoac07]
tags: [f24, us-024, rn-19, documents]
related_adrs: []
openspec_change: openspec/changes/f24-finance-document-pdf/
---

# Finance opens the PDF of documents forwarded to it - portal screen

## Objective

Task #44 (F24, US-024, continuation of #41): finance opens the original PDF of a
document forwarded to it from Documentos recebidos, to handle a charge or a
payment slip without asking for the file.

## Change made

- `ReceivedDocumentsPage` (`document-forwarding`) takes an optional per-item
  `pdfAction` slot, so the feature does not import `document-triage`.
- `src/app/routes/received-documents-routes.tsx` composes
  `ReceivedDocumentPdf`: "Abrir PDF"/"Fechar PDF" with `aria-expanded`,
  showing the triage `PdfViewer` (#20, web PR #21) under the item. No file of
  #21 changes.
- The shared `Button` gains `ariaExpanded` (additive), because a hyphenated
  `aria-expanded` prop on a component is not type-checked and was dropped.

## Resulting behavior

- Each item of Documentos recebidos offers "Abrir PDF"; it shows the PDF under
  the item and becomes "Fechar PDF", which hides it.
- The API decides which file finance may read (backend change
  `f24-finance-document-file`).
- At 390 px by keyboard the PDF opens without horizontal page scroll.
- A seller still gets the access-denied page.

## Impact

- Uses `PdfViewer` and `requestBlob` from web PR #21, merged into `develop`
  (`3397eb4`) with the manager's authorization of 2026-12-10; this branch
  starts from `develop` after it.
- Depends on the backend change being deployed; until then finance sees the
  viewer's "Não foi possível carregar o PDF.".
- No route, dependency, or environment variable.

## Validations executed

- Red: `npx vitest run src/app/document-forwarding.test.tsx` → `Tests 1 failed
| 7 passed (8)`, failing on the missing "Abrir PDF" button;
  `npx playwright test e2e/document-forwarding.spec.ts -g "Task #44"` failed on
  the missing button; typecheck and lint clean.
- Green and Refactor: `src/app/document-forwarding.test.tsx` `Tests 8 passed
(8)`; `e2e/document-forwarding.spec.ts` `4 passed`. No structural refactor
  was needed.
- `pnpm format:check`: "All matched files use Prettier code style!".
- `pnpm verify` as its steps (Windows load): typecheck and lint clean;
  `pnpm test --maxWorkers=2` `Test Files 71 passed (71)`, `Tests 988 passed
(988)`; `spec:validate` `21 passed, 0 failed`; `skills:check` passed.
- `pnpm build`: built.
- `npx playwright test e2e/document-forwarding.spec.ts e2e/document-triage.spec.ts`:
  `7 passed`. Other e2e files do not touch documents.
- Real browser (Chromium, 390 px, keyboard only) against the backend change's
  API with two fictional documents in a disposable database (no AI call): the
  finance inbox listed only the one forwarded to FINANCE; "Abrir PDF" fetched
  the PDF (`blob:` object), the focus stayed on "Fechar PDF"
  (`aria-expanded="true"`), no horizontal scrolling. Headless Chromium has no
  built-in PDF viewer, so the #20 viewer showed its fallback text and "Abrir
  PDF em nova aba". Screenshot:
  [received PDF](assets/f24-finance-document-pdf/received-pdf-390.png).
- After web PR #21 merged (`3397eb4`), the work moved onto `develop` and was
  rerun there: `src/app/document-forwarding.test.tsx` `8 passed`,
  `e2e/document-forwarding.spec.ts` + `e2e/document-triage.spec.ts` `7 passed`,
  typecheck clean.
- `openspec validate f24-finance-document-pdf --strict`: valid.

## Related artifacts

- Task: [task.md](../tasks/finance-document-pdf/task.md)
- Proposal: [proposal.md](../../openspec/changes/f24-finance-document-pdf/proposal.md)
- Spec: [document-forwarding](../../openspec/changes/f24-finance-document-pdf/specs/document-forwarding/spec.md)
- Design: [design.md](../../openspec/changes/f24-finance-document-pdf/design.md)
- Tasks: [tasks.md](../../openspec/changes/f24-finance-document-pdf/tasks.md)
- ADR: Not applicable. A button and a slot reusing an existing viewer; local
  and reversible.

## Usage

As finance, open Documentos recebidos and choose "Abrir PDF" on an item.

## Implementation notes

- Archive after `f24-document-forward` (introduces `document-forwarding`).
- A change to `PdfViewer`'s props in `document-triage` must keep this slot working.
