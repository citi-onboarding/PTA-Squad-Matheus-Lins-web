## Context

See proposal.md for the motivation and specs/churn-risks/spec.md for the
behavior. The backend contract is the published `openapi.json` of the backend
change `f27-churn-risks` (#24): `ChurnRiskList`, `ChurnRiskItem`,
`ChurnLastContact`, `ChurnContact`, and `CustomerChurnRisk`. The portal today:

- `customer-lookup` owns the customer detail schema and the record page
  (`CustomerRecordPage`), which already accepts an `orders` slot that
  `src/app/routes/customer-routes.tsx` fills with the F09 block, because
  features do not import features.
- `role-access.ts` decides which roles open each page; `RequireRole` renders
  "Você não tem acesso a esta página" for the others; `PortalMenu` lists the
  pages a role may open.
- The design system offers `DataTable` (table from a breakpoint, labelled
  cards below, with a row action), `Select`, `Input`, `Modal`, `Alert`,
  `Toast`, `StatusBadge`, and `Card`. There is no multi-line text field.
- F09 keeps list filters in the address and builds query keys from the session
  and every filter.

## Goals / Non-Goals

**Goals:**

- One feature folder for the capability, reusing the F09 composition pattern
  for the record.
- Query keys that change with every input that changes the answer.
- The contact action decided by the role the task grants, while the API stays
  the authority.

**Non-Goals:**

- No optimistic update of the list; a refetch after the contact is enough for
  about 120 customers.
- No shared "risk" type between `customer-lookup` and `churn-risks`; each
  feature validates what it reads.

## Decisions

1. **New feature `src/features/churn-risks/`.** It holds `api/` (list, record
   contact), `types/` (Zod schemas of the #24 contract), `queries/`, `lib/`
   (labels, tones, formatting, filter options, error messages), and
   `components/` (page, list, contact dialog, record block). The name matches
   the backend module and capability. _Alternative:_ put everything in
   `customer-lookup` — rejected: a separate page, its own endpoints, and a
   second responsibility for that feature.

2. **The record block is composed by `src/app`.** `customer-lookup` adds
   `churnRisk: customerChurnRiskSchema.nullable()` to `customerDetailSchema`
   (additive) and a render slot `risk?: (risk: CustomerRisk) => ReactNode` on
   `CustomerRecordPage`, called only when `churnRisk` is not null, so "no
   calculation, no block" is the record's own rule. `CustomerRecordRoute` fills
   the slot with the `churn-risks` block and passes `canRecordContact` from
   the role. A render slot is needed, unlike the F09 `orders` node, because the
   data comes from the record's own query. _Alternative:_ the block fetches the
   customer detail itself — rejected: a second request and a second cache entry
   for the same data. _Alternative:_ `customer-lookup` renders the risk and only
   the action is injected — rejected: the band labels and tones would live in
   two features.

3. **Access.** `ProtectedPage` gains `"churn-risks"` with `MANAGER` and
   `FINANCE`; the route renders under `RequireRole page="churn-risks"`, so a
   seller gets the existing refusal without a request; the menu gains
   "Clientes em risco". "Marcar contato" in the list shows only for `MANAGER`,
   and in the record only for `SELLER`, decided in `src/app` from the session
   role and passed down as a boolean. A seller only opens records of their
   portfolio, so "seller of the portfolio" needs no extra check; the API still
   answers 404 outside it. _Alternative:_ a new entry in `role-access` per
   action — rejected for now: actions are not pages, and two booleans are
   enough.

4. **Filters in the address, sent to the API.** `faixa`, `vendedor`, and
   `segmento` search params; the route parses them (an unknown band reads as
   the default) and the page writes them back with `replace`. The list query
   sends `band` (omitted for "Alto e médio"), `sellerCode`, and `segment`, and
   its key is `["churn-risks", sessionKey, "list", filters]`.
   **Options** come from a second query with only the band
   (`["churn-risks", sessionKey, "list", { band }]`): when no seller or segment
   is chosen both queries share one key and one request. Options are distinct
   seller codes (label "Patrícia (V01)", "Patrícia Lins" when the ERP uses
   the name as the code, or "V01") and segments, sorted by
   label; a chosen value missing from the options is still offered so the
   select never loses it. _Alternative:_ load the band once and filter seller
   and segment in the browser — rejected: duplicates the API filter rules
   (trim, exact match) that #24 already tests. _Alternative:_ derive options
   from the filtered answer — rejected: choosing a seller would hide every other
   seller.

5. **Recording a contact.** `recordContact(client, customerCode, note)` posts
   `{ note }` (trimmed; blank sent as `null`) and validates `ChurnContact`. A
   `useMutation` per screen: on success the list invalidates
   `["churn-risks", sessionKey, "list"]` and closes the dialog; the record
   keeps the returned `contactedAt` in component state and shows the
   confirmation, which disappears when the record unmounts. The 500-character
   limit is checked before sending (the field shows a counter and the error);
   404 maps to "Este cliente não está mais disponível para você." and every
   other failure to the generic message, never the API `detail` (same rule as
   F07). The dialog keeps the typed note on failure.

6. **Presentation.** `DataTable` with `tableFrom="xl"` (seven columns and
   the action do not fit a tablet, nor a 1024 px screen once the portal menu
   takes its side column; a new `xl` breakpoint of the design system), the row action "Marcar contato", and labelled cards below.
   Band badges: Alto → `error`, Médio → `warning`, Baixo → `neutral`, added
   to the "Domain status mapping" of `DESIGN.md`. Dates through
   `parseAbsolute` and the `format-recife` helpers; money through `reais`. The
   note uses a new design-system `Textarea` in `workspace-controls.tsx`, with
   label, hint, counter, and error like `Input`, documented in `DESIGN.md`.
   _Alternative:_ a single-line `Input` with `maxLength` — rejected: notes are
   sentences and a hard `maxLength` would hide the limit instead of explaining
   it.

7. **Illustrative prototype.** `customer-lookup.tsx` and its fixtures (the
   `/design-system/ficha` preview) stay as they are; the new block is the real
   one. Removing the preview is not part of this change.

8. **No ADR.** The record slot follows the composition already used by F09
   and the remaining choices are local to one feature and reversible.

## Risks / Trade-offs

- [Two requests when a seller or segment is chosen] → small lists (≈120
  customers); both cached per session and filter.
- [The record confirmation is lost on reload] → accepted by the task decision
  of 2026-12-06; the contact stays in the API and appears in the list.
- [The backend adds fields or values] → Zod objects strip unknown fields; a new
  band value fails validation and shows the load error, which surfaces the
  contract change instead of hiding it.
- [The API grants finance contacts the portal hides] → intentional; the UI
  reflects the task, the API stays the authority (RN-08).

## Migration Plan

Frontend only and additive. Deploy after backend #24 is live (it is on the
backend `main`). Rollback: revert the pull request; the record without the
slot ignores `churnRisk`.
