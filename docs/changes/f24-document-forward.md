---
change_id: f24-document-forward
date: 2026-12-09
status: in-progress
owners: [thiagoac07]
tags: [F24, US-024, RN-08, documents]
related_adrs: []
openspec_change: openspec/changes/f24-document-forward/
---

# Out-of-standard documents: forward block and Documentos recebidos

## Objective

An OTHER document from the triage reached nobody who should handle it. Task
#41 (F24, US-024) lets the uploader forward it to Financeiro or Gerente, with
the triage's suggestion preselected, and gives both an inbox page.

## Change made

- New feature `src/features/document-forwarding/`: Zod types of the backend
  contract, `forwardDocument` and `listInbox`, the inbox query (keyed by
  session) and the forward mutation, the Portuguese texts, `ForwardBlock` and
  `ReceivedDocumentsPage`.
- `ForwardBlock` takes `documentId`, `other` and `onForwarded`; it calls
  `onForwarded` after a forward or a 409 so the host reads the document again.
  It is not routed yet: fitting it into the #20 triage detail waits for web PR
  #21 and goes through the app layer.
- App layer: the `received-documents` page (FINANCE, MANAGER) in
  `role-access.ts`, the "Documentos recebidos" menu item and the
  `/documentos/recebidos` route. MSW defaults answer an empty inbox.

## Resulting behavior

- The block shows the summary, Financeiro/Gerente with the suggestion
  preselected and its reason, an optional note and "Encaminhar"; without a
  suggestion it asks "Escolha o destino." before sending.
- After a forward: "Encaminhado para Gerente por [nome] em [data] às [hora]",
  without the form. A forwarded document shows the same text.
- A 409 shows "Este documento já foi encaminhado."; other failures keep the
  form and the note; a note over 500 characters is not sent.
- Documentos recebidos lists file, summary, "Encaminhado por [nome] em
  [data]" and the note; "Nenhum documento recebido" when empty; an error
  offers "Tentar de novo".
- Sellers and administrators have no menu item and see "Você não tem acesso a
  esta página".

## Impact

- **Routes and navigation:** a new protected route and menu item for finance
  and the manager. Other pages unchanged.
- **API:** consumes `POST /documents/{id}/forward` and `GET /documents/inbox`
  from the backend change `f24-document-forward`, which must ship first.
- **Components:** v2 `Alert`, `Button`, `Textarea`, `LoadingIndicator`; no new
  shared component and no new dependency.

## Validations executed

All on 2026-12-09, Windows, Node 26 with
`NODE_OPTIONS=--no-experimental-webstorage`; Vitest with `--maxWorkers=2`
(the default workers time out on this machine).

| Gate                                                        | Result                                                                                                                             |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                         | `All matched files use Prettier code style!`                                                                                       |
| `pnpm verify` (parts, Vitest with `--maxWorkers=2`)         | typecheck and lint clean; `Tests 719 passed (719)`; OpenSpec `Totals: 17 passed, 0 failed`; skills check passes                    |
| `pnpm build`                                                | exit 0                                                                                                                             |
| `pnpm exec vitest run --coverage --maxWorkers=2`            | `Tests 719 passed (719)`; all files 94.99% statements, 92.58% branches, 97.1% functions, 96.03% lines                              |
| `pnpm test:e2e`                                             | `113 passed`, `2 skipped`, `1 failed`: the F13 dashboard keyboard spec; rerun alone `5 passed` (intermittent, outside this change) |
| `pnpm exec openspec validate f24-document-forward --strict` | `Change 'f24-document-forward' is valid`                                                                                           |

Red, Green and Refactor evidence:
[red](../../openspec/changes/f24-document-forward/red-evidence.md),
[green](../../openspec/changes/f24-document-forward/green-evidence.md),
[refactor](../../openspec/changes/f24-document-forward/refactor-evidence.md).

Browser check against the local F24 API (disposable database, fictional data):
at 390 px with the keyboard only the manager opened Menu → Documentos recebidos
and saw her document with "Encaminhado por Patrícia Lins em 09/12/2026 às
20:57" and the note; finance saw only her document; the seller had no menu item
and saw the access message. Horizontal overflow 0 and no axe violation at 390,
768 and 1280 px.

![Documentos recebidos at 390 px](assets/f24-document-forward/received-documents-390.png)
![Documentos recebidos at 768 px](assets/f24-document-forward/received-documents-768.png)
![Documentos recebidos at 1280 px](assets/f24-document-forward/received-documents-1280.png)
![Seller at 390 px](assets/f24-document-forward/received-documents-seller-390.png)

## Related artifacts

- Task: [docs/tasks/document-forward/task.md](../tasks/document-forward/task.md)
- Proposal: [proposal.md](../../openspec/changes/f24-document-forward/proposal.md)
- Specification: [document-forwarding](../../openspec/changes/f24-document-forward/specs/document-forwarding/spec.md)
- Design: Not applicable; no cross-cutting decision (the block is a feature
  component and the page follows the existing route pattern).
- Tasks: [tasks.md](../../openspec/changes/f24-document-forward/tasks.md)
- ADR: Not applicable. A local, reversible feature with one route and one menu
  item; it adds no dependency, boundary or design-system change, so no
  trigger in `docs/adr/README.md` is reached.

## Usage

- Finance and the manager open "Documentos recebidos" in the menu.
- The triage detail renders `<ForwardBlock documentId other onForwarded />`
  for a document whose `other` is not null (after web PR #21).

## Implementation notes

- The 390 px scenario is covered for the page in Playwright + axe; for the
  block only by the Vitest keyboard test, because the block has no route yet.
  Its Playwright + axe check comes with the fitting (task 5.5, review M1).
- When fitting the block, render it with `key={documentId}`: the destination
  comes from the suggestion only on the first render.
- `noteError` repeats the churn-risks 500-character rule; promoting it to
  `src/shared` is a possible later cleanup outside this change.
