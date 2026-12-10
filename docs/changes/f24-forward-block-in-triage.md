---
change_id: f24-forward-block-in-triage
date: 2026-12-10
status: in-progress
owners: [thiagoac07]
tags: [f24, us-024, rn-08, documents]
related_adrs: []
openspec_change: openspec/changes/f24-forward-block-in-triage/
---

# Forward block in the triage detail of an OTHER document

## Objective

Task #41 (F24, US-024) built the forward block but could not show it: the
triage detail (#20) only reached `develop` with web PR #21. This continuation
(task 5.5 of `f24-document-forward`) puts the block in the triage detail of an
OTHER document, so documents can be forwarded from the portal.

## Change made

- `document-triage`: the detail type and schema keep `other` as received
  (`unknown`); `DocumentDetailPage` takes an `otherAction(document, refresh)`
  slot, rendered for an OTHER document with `other`, where `refresh`
  invalidates the detail query.
- `src/app/routes/triage-routes.tsx` parses `other` with
  `document-forwarding`'s `otherDocumentSchema` and renders `ForwardBlock` with
  `key={document.id}` (review M1 of #41) and `onForwarded={refresh}`; a shape
  mismatch renders nothing. No feature imports another.

## Resulting behavior

- The triage detail of an OTHER document shows "Documento fora do padrão": the
  summary, the suggested destination preselected, the note, and "Encaminhar".
- After forwarding, the detail is read again and shows "Encaminhado para … por
  … em …"; the document reaches that destination's Documentos recebidos.
- ORDER and CONTRACT documents show no forward block.
- At 390 px by keyboard the block works without horizontal scroll.

## Impact

- Reads `other` of `GET /documents/:id` and posts `POST /documents/:id/forward`,
  both served by the backend since #41. No route, dependency, or environment
  variable.

## Validations executed

- Red: `npx vitest run src/app/document-triage.test.tsx` → `Tests 2 failed |
69 passed (71)`, both on the missing region "Documento fora do padrão"; the
  ORDER guard passed. `npx playwright test e2e/document-triage.spec.ts -g "forwarding from the triage"`
  failed on the missing region. Typecheck and lint clean.
- Green and Refactor: `src/app/document-triage.test.tsx` `Tests 71 passed
(71)`; `e2e/document-triage.spec.ts` `4 passed`; forwarding feature tests
  `16 passed`. No structural refactor was needed.
- `pnpm format:check`: "All matched files use Prettier code style!".
- `pnpm verify` as its steps (Windows load): typecheck and lint clean;
  `pnpm test --maxWorkers=2` `Test Files 71 passed (71)`, `Tests 992 passed
(992)`; `spec:validate` `23 passed, 0 failed`; `skills:check` passed.
- `pnpm build`: built.
- `npx playwright test e2e/document-triage.spec.ts e2e/document-forwarding.spec.ts`:
  `8 passed`.
- Real browser (Chromium, 390 px, keyboard only) against the `develop` API with
  a fictional OTHER document in a disposable database (no AI call): the block
  showed the summary with Financeiro preselected; "Encaminhar" by keyboard
  showed "Encaminhado para Financeiro por Juliana Freitas em 10/12/2026 às
  18:43"; finance's inbox then listed the document; no horizontal scrolling.
  Screenshot: [forward in triage](assets/f24-forward-block-in-triage/forward-in-triage-390.png).
- `openspec validate f24-forward-block-in-triage --strict`: valid.

## Related artifacts

- Task: [task.md](../tasks/forward-block-in-triage/task.md)
- Proposal: [proposal.md](../../openspec/changes/f24-forward-block-in-triage/proposal.md)
- Spec: [document-forwarding](../../openspec/changes/f24-forward-block-in-triage/specs/document-forwarding/spec.md)
- Design: [design.md](../../openspec/changes/f24-forward-block-in-triage/design.md)
- Tasks: [tasks.md](../../openspec/changes/f24-forward-block-in-triage/tasks.md)
- ADR: Not applicable. A slot and a composition reusing existing components;
  local and reversible.

## Usage

As the uploader or the manager, open an OTHER document in Triagem, choose the
destination, optionally write a note, and choose "Encaminhar".

## Implementation notes

- Closes task 5.5 of `f24-document-forward`. Archive after it, then
  `f24-finance-document-pdf`.
