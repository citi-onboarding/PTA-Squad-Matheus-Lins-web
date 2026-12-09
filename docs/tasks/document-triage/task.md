---
title: Document triage screen with human review (F18, F19, F20)
date: 2026-12-08
owners: [FlavioNorberto]
tags:
  [
    F18,
    F19,
    F20,
    US-018,
    US-019,
    US-020,
    RN-08,
    RN-10,
    RN-13,
    RN-19,
    document-triage,
  ]
related_specs:
  - openspec/changes/f18-document-triage/specs/document-triage/spec.md
related_adrs: [ADR-0003]
---

# Document triage screen with human review (F18, F19, F20)

## Objective

Sellers and the manager receive orders and supply contracts as PDFs. The backend
already stores an uploaded PDF, runs the AI triage, and proposes the type, the
customer, the order items, and the contract terms (backend #16 to #19), but the
portal has no screen for it. This task gives them that screen: upload the PDF,
follow the triage, check the result next to the document, correct it, and
confirm. Nothing read from a document is saved without an explicit human
confirmation (RN-10). Card #20 of the Sprint 3 release guide; due 2026-12-11.

## Scope

### Included

- `/triagem` route and menu entry "Triagem" for sellers and the manager: upload
  one PDF and list the visible documents.
- Document detail: the PDF on the left; on the right, type and reason, customer
  (or the customer options to choose from), notes found in the document, and the
  agent steps. At 390 px the two panes stack.
- The PDF comes from `GET /documents/:id/file` and is shown by the browser's own
  viewer; when the browser cannot show it inline, an "Abrir PDF em nova aba" link
  is shown.
- Order documents: the proposed items with the PDF excerpt (page and text), the
  alerts, the items for review with an editable product code and quantity, item
  removal with "Desfazer" until confirmation, and "Confirmar e abrir o pedido",
  which creates the Draft order and opens it on the new-order screen (#7).
- Contract documents: a form with the proposed fields, the amendment notice, and
  "Salvar contrato" (`POST /contracts`, #21) for the manager; sellers see the
  proposal read-only. When no customer was identified, the manager types the
  customer code.
- States: received or processing (refreshes on its own), unreadable, AI error,
  AI spending limit reached, and already confirmed.

### Out of scope / Non-goals

- "Other" documents: only the type and the reason; summary and routing are F24
  (Should).
- The PDF price next to the ERP price (F25, Could).
- The contracts list: `/contratos` already exists (change `f21-contracts`); the
  saved contract shows there with no change to that page.
- Product search and customer search inside the triage: codes are typed in this
  task; search is a follow-up.
- Any backend change in this repository. `GET /documents/:id/file` is a separate
  backend task, approved on 2026-12-08 as an exception to the card's "no API
  change"; this task consumes it.
- Re-running the agent, deleting documents, or uploading several files at once.
- A new PDF-rendering library.

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | Upload: one `file`, `application/pdf`, at most 10 MB. Order confirmation: `items[]`, 1 to 200, each with `productCode` (trimmed, 1–40 characters) and `quantity` (positive integer). Contract: `number` (1–50), `customerCode` (1–20), `startDate` and `endDate` (`YYYY-MM-DD`, end not before start), `noticeDays` (0–3650), `autoRenewal`, `paymentTermDays` (1–12 distinct ascending whole days, 1–365), `minimumMonthlyVolumeCents` (integer cents, entered and shown as `R$ 1.234,56`, RN-13), `hasAmendment`, and `documentId` = the triage document. |
| Uniqueness | A contract number is unique (409). A document's customer is chosen once (409). An order document is confirmed once (409).                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Listing    | Documents in the order `GET /documents` answers (newest first), with file name, type, customer code, status, and upload date and time in America/Recife. A seller sees only their own uploads; the manager sees all (RN-08, enforced by the API).                                                                                                                                                                                                                                                                                                           |
| Update     | Corrections to items and contract fields stay on the screen until confirmation; leaving without confirming saves nothing. Choosing a customer among the options is itself a confirmation and is saved at once (`PATCH /documents/:id/customer`).                                                                                                                                                                                                                                                                                                            |
| Deletion   | Not applicable. Removing an item only changes what is sent on confirmation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Errors     | 400, 404, 409, and 422 show Brazilian Portuguese messages; the API's English `detail` is never shown. A document 404 reads "Documento não encontrado". 401 follows the existing expired-session flow. An unreadable document reads "Não foi possível ler este arquivo". A run that failed because the AI spending limit was reached shows "Limite de gasto de IA atingido" and that the triage did not run. No confirmation is offered in any failure state.                                                                                                |

## Acceptance criteria

- [ ] Given a seller, when they upload a PDF, then they see the document processing and, when it finishes, the result next to the PDF.
- [ ] Given a file that is not a PDF or is larger than 10 MB, when the seller uploads it, then a Portuguese message explains why and nothing is added to the list.
- [ ] Given several documents, when the seller opens Triagem, then the list shows the newest first with file name, type, customer, status, and date.
- [ ] Given an order with items for review, when the seller tries to confirm without correcting them, then the screen shows what is missing and does not confirm.
- [ ] Given an order item the seller cannot resolve, when they remove it and confirm, then the order is created without it; before confirming, "Desfazer" brings it back.
- [ ] Given a checked order proposal, when the seller confirms, then the order opens as Draft on the new-order screen.
- [ ] Given an order document already confirmed, when the seller confirms again, then the screen says it was already confirmed and opens nothing.
- [ ] Given a proposed contract, when the manager corrects the end date and saves, then the contract appears in the contracts list.
- [ ] Given a contract with an amendment, when the detail opens, then the amendment notice is shown.
- [ ] Given a contract document, when a seller opens it, then they see the proposal read-only, without "Salvar contrato".
- [ ] Given a document with customer options, when the person picks one, then the result shows the chosen customer.
- [ ] Given a seller, when they open another seller's triage by its address, then they see "Documento não encontrado".
- [ ] Given an unreadable document, when it is opened, then the screen reads "Não foi possível ler este arquivo" and offers no confirmation.
- [ ] Given a document that failed with an AI error, when it is opened, then the screen says the triage failed, in Portuguese, and offers no confirmation.
- [ ] Given a document that ended FAILED because the environment reached the AI spending limit, when the person opens the triage, then they see "Limite de gasto de IA atingido" and that the triage did not run, without a confirm button.
- [ ] Given a seller and a PDF of a customer from another portfolio, when the triage finishes, then they see the name and the seller who owns the portfolio, the notice, and the confirm button disabled, without credit data.
- [ ] Given a proposal with a blocked customer, overdue receivables, and a total above the limit, when the screen shows it, then the three alerts appear.
- [ ] Given a run that ended in error because the AI answered outside the format, when the person opens it, then they see that the reading failed and nothing was saved, without a confirm button.
- [ ] Given a contract with an amendment and dates written out in words, when the screen shows it, then the dates are in dd/mm/aaaa and the amendment notice appears.
- [ ] Given a browser that cannot show the PDF inline, when the detail opens, then "Abrir PDF em nova aba" opens the document.
- [ ] Given the screen at 390 px and the keyboard only, when the seller goes through the whole flow, then there is no horizontal scroll and every button is reachable.

## Technical constraints

- Midnight Radiance 2 (`DESIGN.md`, ADR 0003; the card's "ADR 0001" is
  superseded) and the existing components.
- Zod validation of every response at the feature boundary; date-times parsed
  with `parseAbsolute`.
- `ApiClient` injected into `api/*.ts`; TanStack Query for server state.
- A feature never imports another: opening the order is navigation to
  `/pedidos/:id`, and saving the contract calls `POST /contracts` from this
  feature.
- Tests with MSW responses in the shape of backend `main` (#16, #17, #21) and of
  the unmerged branches `feat/f19-order-from-pdf` and `feat/f20-contract-from-pdf`;
  end-to-end checking is task #29.
- No new dependency without approval.

## Context and references

- PRD US-018 to US-020, section 10.1; RN-08, RN-10, RN-13, RN-19; the triage
  screen prototype.
- Backend `src/modules/documents` and `src/modules/contracts`; backend ADR 0015
  (customer identification only, no credit data).
- Depends on #16, #17, #21, #7 (done), the backend task for
  `GET /documents/:id/file`, and the merge of F19 and F20 in the backend.
- Decisions of 2026-12-08: PDF route requested from the backend; build before the
  F19/F20 merge and reconcile after it; inline viewer with a link fallback; seller
  read-only on contracts; "already confirmed" from the 409 (the detail does not
  expose the created order); typed product and customer codes; item removal with
  undo.
- PM review against the PRD, 2026-12-08 (no API change): a seller's customer
  from another portfolio shows the name, code, and owner seller with "Cliente de
  outra carteira: você não pode montar este pedido" and a disabled confirm
  button (items read-only), while the manager sees it normally (RN-08, ADR 0015);
  the proposal alerts are highlighted above the items, the price alert also on
  its item (US-019); an AI answer outside the format twice reads "A leitura do
  documento falhou. Nada foi gravado." without confirmation (US-023, detected by
  the run error `Invalid AI answer:`); contract dates always dd/mm/aaaa (typed as
  text), "Data de fim calculada" when `endDateComputed`, the notice "Este
  contrato tem termo aditivo: valem a vigência e as condições do aditivo mais
  recente" when `hasAmendment`, and empty fields for review highlighted
  (US-020). After the F19 merge, "already confirmed" comes from `orderId`,
  `orderConfirmedBy`, and `orderConfirmedAt`.

## Pending decisions

None.
