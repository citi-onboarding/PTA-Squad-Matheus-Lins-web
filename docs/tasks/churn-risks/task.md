---
title: Customers at risk in the dashboard and in the customer record (F27)
date: 2026-12-06
owners: [FlavioNorberto]
tags: [f27, us-027, us-004, churn-risk, rn-08, rn-13]
related_specs: [openspec/changes/f27-churn-risks/specs/churn-risks/spec.md]
related_adrs: [ADR-0003]
---

# Customers at risk in the dashboard and in the customer record (F27)

## Objective

The churn model now writes a risk result per customer, and the backend serves
it (backend change `f27-churn-risks`, task #24). The portal does not show it
yet. A manager must see which customers are at risk and which seller to chase,
and a seller must see the risk in the customer record and record that they
called (US-027 and the risk criterion of US-004). This task adds the
"Clientes em risco" screen for manager and finance, the "Marcar contato"
action, and a risk block in the customer record backed by real data instead of
the illustrative example.

## Scope

### Included

- "Clientes em risco" at `/clientes-em-risco`, for manager and finance, with a
  menu entry for those roles:
  - Each customer with customer name and code, seller (shown once when the
    ERP uses the seller name as the code), band, main reason, last
    purchase, revenue of the last 12 months, and last contact (date, who
    recorded it, and note).
  - Highest risk first, as the API returns it.
  - A band selector: "Alto e médio" (default), "Alto", "Médio", and "Baixo".
  - Filters by seller and by segment, combined with each other and with the
    band; their options come from the customers the list loads.
  - A table on wide screens that turns into cards on narrow screens.
  - An empty state when no customer matches.
- "Marcar contato" with an optional note (up to 500 characters):
  - on each item of the list, for the manager only (finance sees the list
    without the action);
  - in the customer record, for the seller of that portfolio only (manager and
    finance see the block without the action).
  - After a contact is recorded in the list, the item shows its date and who
    recorded it.
  - After a contact is recorded in the record, a confirmation shows the date
    and time the API returned; it is not kept after the page reloads.
- Risk block in the customer record: band, main reason, and calculation date,
  for any band (HIGH, MEDIUM, or LOW). When the customer has no calculation
  (`churnRisk` null), no block appears.
- A seller who opens `/clientes-em-risco` sees "Você não tem acesso a esta
  página".

### Out of scope / Non-goals

- Customers at risk on the seller's home screen (F28, Should).
- Any API change (#24 is done): no new endpoint for seller or segment options,
  no last contact in the customer detail.
- Showing the last contact or a contact history in the customer record.
- "Marcar contato" for finance, or for the manager from the customer record,
  although the API allows it.
- Showing the model's probability; it only drives the API ordering.
- Editing or deleting contacts (the API does not allow it).
- Pagination: about 120 customers in total.
- Customer churn training or model work (#25, #26).
- Removing or reworking the illustrative prototype in
  `src/features/customer-lookup/customer-lookup.tsx` beyond what the record
  block needs.

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | `GET /churn-risks` → `{ items: [...] }`, each item `customerCode`, `customerName`, `segment`, `seller { code, name \| null }`, `band` (`HIGH`, `MEDIUM`, `LOW`), `probability` (0–1), `mainReason`, `calculatedAt`, `lastPurchaseAt \| null`, `revenueLast12MonthsCents` (integer), `lastContact { contactedAt, user { id, name }, note \| null } \| null`. `GET /customers/{code}` and `POST /customers/{code}/refresh` add `churnRisk { band, mainReason, calculatedAt } \| null`. Money in reais (`R$ 1.234,56`, RN-13); dates in America/Recife. Bands shown as Alto, Médio, Baixo. |
| Uniqueness | Not applicable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Listing    | Order as returned by the API: highest probability first, then customer code. Without `band` the API returns HIGH and MEDIUM. `sellerCode` and `segment` are exact matches, trimmed, never sent blank. A seller sees only their own contacts; manager and finance see everyone's (enforced by the API).                                                                                                                                                                                                                                                                                  |
| Update     | `POST /churn-risks/{customerCode}/contacts` with `{ note }` optional, trimmed, at most 500 characters; blank is stored as null. The server sets the contact time. 201 returns `id`, `customerCode`, `contactedAt`, `note`, `user { id, name }`.                                                                                                                                                                                                                                                                                                                                         |
| Deletion   | Not applicable: contacts cannot be edited or deleted.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Errors     | Seller on `/clientes-em-risco`: "Você não tem acesso a esta página", with no request. 401 returns to the sign-in page. Listing 400/403/500 and contact 400/403/404/500 show a Portuguese message (never the API `detail`), with retry where it makes sense. A note over 500 characters is blocked before sending.                                                                                                                                                                                                                                                                       |

## Acceptance criteria

- [ ] Given the manager, when she opens Clientes em risco, then she sees the customers at risk, highest risk first, each with customer, seller, band, reason, last purchase, revenue of 12 months, and last contact.
- [ ] Given no band chosen, when the list loads, then only HIGH and MEDIUM customers appear and the selector shows "Alto e médio".
- [ ] Given the band "Baixo" is chosen, when the list loads, then only LOW customers appear.
- [ ] Given the seller and segment options taken from the loaded customers, when a seller and a segment are chosen, then the list shows only the matching customers.
- [ ] Given finance, when it opens Clientes em risco, then it sees the list and the last contacts without "Marcar contato".
- [ ] Given a seller whose code is the seller name, as the ERP sends it, when the list and the seller filter show it, then the name appears once.
- [ ] Given no customer matches the filters, when the list loads, then an empty state appears.
- [ ] Given a customer in the list, when the manager marks the contact with or without a note, then the item shows the contact date and who recorded it.
- [ ] Given a note over 500 characters, when the user tries to record the contact, then it is not sent and the field explains the limit.
- [ ] Given the contact request fails, when the user records it, then a Portuguese error appears and the user may try again.
- [ ] Given a seller, when they open `/clientes-em-risco`, then they see "Você não tem acesso a esta página" and the menu does not list the page.
- [ ] Given a customer at high risk, when the seller of that portfolio opens its record, then they see the band, the reason, and the calculation date, and can record the contact, after which a confirmation shows the date and time of the contact.
- [ ] Given a customer at low risk, when its record opens, then the risk block shows the band "Baixo", the reason, and the calculation date.
- [ ] Given a customer without a risk calculation, when its record opens, then no risk block appears.
- [ ] Given the manager or finance, when they open the record of a customer at risk, then they see the risk block without "Marcar contato".
- [ ] Given widths of 390, 768, and 1280 px, when the list and the record open, then there is no horizontal scrolling, the list turns into cards on narrow screens, and every action works with the keyboard.

## Technical constraints

- Calls through `src/shared/lib/api` with the session's auth headers and 401
  handling; responses validated with Zod at the feature boundary; dates parsed
  with `parseAbsolute`.
- New feature folder for the capability (name aligned with the backend
  capability); features do not import features, so the customer record receives
  the risk block from `src/app`, as F09 does with the orders block.
- `customer-lookup` keeps its own detail schema; `churnRisk` is an additive,
  nullable field.
- TanStack Query with an injected `ApiClient`; query keys include the session
  and every filter; a recorded contact refreshes the list.
- Design system only (`DESIGN.md`, Midnight Radiance 2, ADR 0003). A missing
  variant is added to the design system and documented in `DESIGN.md` in the
  same pull request.
- Mobile first; 390, 768, and 1280 px; touch targets of at least 44 px; AA
  contrast; labelled fields.
- Component tests with MSW responses in the shape of the #24 contract
  (`openapi.json` of the backend); Playwright + axe for the new route and the
  record block.
- The last ERP sync is shown by the portal layout on every page (US-002).

## Context and references

- PRD: US-004, US-027, section 10.1 (Clientes em risco), RN-08, RN-13.
- Backend change `f27-churn-risks` (PR #21): spec `churn-risk-follow-up`,
  `design.md`, ADR 0012 (churn risk table contract), and `openapi.json`
  (`ChurnRiskList`, `ChurnRiskItem`, `ChurnContact`, `CustomerChurnRisk`).
- Web: `src/features/customer-lookup` (customer record),
  `src/features/auth/lib/role-access.ts`, `src/app/routes/customer-routes.tsx`
  (record composition), change `f09-order-tracking` (table that turns into cards).
- Release guide Sprint 3, #26; depends on #24 and on the Sprint 2 portal
  structure; does not depend on #25.

## Pending decisions

None. Decided by the developer with the task as the source on 2026-12-06 and
confirmed by the PM (Matheus) on 2026-12-06:

1. Who marks the contact: the manager in the list and the portfolio's seller in
   the record, as the task says; finance only views.
2. Risk block in the record: shown whenever a calculation exists, for any band;
   nothing when there is none.
3. After a contact in the record: a confirmation with the date and time from the
   API response; the record does not show the last contact (not required by the
   task, and it would need an API change).
4. Seller and segment filter options: taken from the customers the list loads.
5. Band selector: "Alto e médio" (default), "Alto", "Médio", and "Baixo".
