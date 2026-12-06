## Why

Supply contracts passed their notice deadline unnoticed because they sit as PDFs
in a folder (PRD 4.1). The manager needs one screen with every contract and the
state of its notice period, closest deadline first, to decide in time whether
to renew (F21, US-021, EP-09, RN-11). The backend change `f21-contracts` stores
the contracts and calculates the deadline and the state; `/contratos` still
shows an "under construction" placeholder.

## What Changes

- `/contratos` shows the stored contracts instead of the placeholder: customer
  (name and code), number, end date, notice deadline, and state, in the order
  the API answers (closest deadline first).
- The state stands out as a status badge with its text: "Em dia", "Avisar até
  dd/mm/aaaa", "Prazo de aviso vencido", or "Vencido".
- Filters by state and by customer, kept in the address so a reload keeps them.
- A table on wide screens and labelled cards at 390 px.
- Loading, empty, error with "Tentar de novo", and access-denied states.
- `DESIGN.md` gains the contract rows of the domain status mapping.

Non-goals:

- Contract notices and "mark as handled" (F22, US-022).
- Creating, editing, or deleting a contract on this screen: the triage review
  (card #20) saves contracts.
- PDF reading and triage screens (cards #19 and #20), and a contract detail
  page.
- Any backend change.

## Capabilities

### New Capabilities

- `contracts`: the manager's contract list with the notice deadline and state,
  its filters, and its loading, empty, error, and denied states.

### Modified Capabilities

None. The access rule for `/contratos` (manager only) is unchanged.

## Impact

- **Business:** the manager sees which contracts need notice within 30 days and
  which already missed it, without opening PDFs.
- **API contract:** reads `GET /contracts` with optional `status` and
  `customerCode`; the answer is validated with Zod at the feature boundary. No
  other endpoint is used.
- **Security:** the API enforces manager-only access (RN-08); the screen only
  reflects it and makes no request for other roles. Query keys include the
  session key, so one user's contracts never show for another.
- **Code:** a new `src/features/contracts` feature and the `/contratos` route in
  `src/app/router.tsx`. No new dependency.
- **Documentation:** `DESIGN.md` status mapping, `docs/tasks/contracts/task.md`,
  `docs/changes/f21-contracts.md`, and the changes index.
