---
change_id: f27-churn-risks
date: 2026-12-06
status: in-progress
owners: [FlavioNorberto]
tags: [F27, US-027, US-004, RN-08, RN-13, churn-risks]
related_adrs: []
openspec_change: openspec/changes/f27-churn-risks/
---

# Clientes em risco and the churn risk on the customer record

## Objective

Let managers see which customers are about to stop buying and which seller
should call them, and let sellers see a customer's risk and record that they
called (F27, US-027, and the risk criterion of US-004). The backend already
calculates the risk (`f27-churn-risks`, churn model in `ml/`), but the portal
showed it nowhere and had no way to record a contact.

## Change made

- A new feature, `src/features/churn-risks`:
  - Zod schemas for the backend `f27-churn-risks` contracts (the list and the
    recorded contact);
  - two API functions: list the customers at risk (`GET /churn-risks` with
    `band`, `sellerCode`, `segment`) and record a contact
    (`POST /churn-risks/{code}/contacts`, the note trimmed or `null`);
  - query options keyed by the session and every filter, with no automatic
    retry, and a contact mutation that invalidates the session's lists;
  - `churn-risk-view.ts`, the pure display rules: band labels and tones,
    seller label, Recife dates, filter options, note limit, error messages.
- Screens and components:
  - Clientes em risco (`/clientes-em-risco`): a band selector and seller and
    segment filters, the list (`DataTable` with `tableFrom="xl"`), empty and
    error states, and a "Marcar contato" dialog;
  - `CustomerRiskBlock`, the "Risco de deixar de comprar" block of the
    customer record.
- The filters live in the address (`faixa`, `vendedor`, `segmento`) and replace
  the history entry. The seller and segment options come from a second query by
  band alone, so choosing a seller does not shrink the seller list. A chosen
  value the loaded customers lack (a shared link) stays in its select.
- The customer detail schema (`customer-lookup`) gains the required, nullable
  `churnRisk {band, mainReason, calculatedAt}` the backend now sends on
  `GET /customers/{code}` and on the refresh (F03).
- The customer record gains an optional `risk` slot. `src/app` fills it with
  `CustomerRiskBlock`, so the two features never import each other, the same
  composition as the F09 `orders` slot.
- A new `churn-risks` page rule (manager and finance), a "Clientes em risco"
  menu entry, and the route. `src/app` decides who records a contact: the
  manager on the list, the seller on the record.
- In the design system, documented in DESIGN.md:
  - a new `Textarea` with hint, character counter, and an error linked by
    `aria-describedby`;
  - the churn band mapping: Alto → error, Médio → warning, Baixo → neutral.
- The ERP uses the seller name as the seller code, so the seller is shown once
  when name and code are equal (found in the manual check, specified, and
  covered by tests).

## Resulting behavior

- Managers and finance see "Clientes em risco" in the menu. Sellers and
  administrators get "Você não tem acesso a esta página" with no request.
- The list shows, highest risk first: customer name and code; seller as
  "Name (code)", only once when the name is the code, or only the code without
  a name; band ("Alto", "Médio", "Baixo"); main reason; last purchase date or
  "Sem compras"; revenue of the last 12 months in reais; and the last contact
  with date, time, author, and note, or "Sem contato registrado". The model's
  probability is never shown. Dates are in America/Recife.
- The band selector offers "Alto e médio" (default, no band sent), "Alto",
  "Médio", and "Baixo". Seller and segment filters start at "Todos". Every
  filter survives a reload.
- Empty states read "Nenhum cliente em risco no momento." without filters and
  "Nenhum cliente encontrado com esses filtros." with any filter. A failure
  reads "Não foi possível carregar os clientes em risco." with "Tentar de
  novo". An expired session (401) returns to the sign-in page without that
  message.
- The manager's "Marcar contato" opens a dialog with an optional note of up to
  500 characters. A longer note is not sent and the field explains the limit.
  After the API accepts, the item shows the new last contact. A 404 reads
  "Este cliente não está mais disponível para você."; any other failure reads
  "Não foi possível registrar o contato. Tente de novo." and keeps the note.
  The API's own text is never shown. Finance sees no action.
- The customer record shows "Risco de deixar de comprar" with band, reason, and
  "Calculado em dd/mm/aaaa" for any band when a calculation exists, and no block
  without one. A refreshed record shows the refreshed risk.
- On the record, only the seller gets "Marcar contato". After the API accepts,
  the block reads "Contato registrado em dd/mm/aaaa às HH:mm.", which is not
  kept when the record is opened again.

## Impact

- Routes and navigation: `/clientes-em-risco`, plus a menu entry for managers
  and finance. Existing routes are unchanged.
- Components: `Textarea` is new and shared. The customer record gains an
  optional slot and renders as before when the customer has no risk.
- API: requires the backend change `f27-churn-risks` (`GET /churn-risks`,
  `POST /churn-risks/{code}/contacts`, and `churnRisk` on the customer
  detail). Against a backend without `churnRisk`, the customer record fails
  its response validation, so both changes must ship together.
- Tests of other features: the F04 menu test, the role-access matrix, and the
  customer fixtures (unit and e2e) now include the menu entry, the
  `churn-risks` rule, and `churnRisk: null`.
- Risk: the list has no pagination and inherits the backend's limits.

## Validations executed

Every gate below ran on the code of the branch; the last run is after the
merge with `main`.

- `pnpm verify` (typecheck, lint, test, spec validation, skills): typecheck and
  lint clean, `Test Files 45 passed (45)`, `Tests 490 passed (490)`,
  `openspec validate` `Totals: 11 passed, 0 failed (11 items)`, skills check
  clean.
- `pnpm test:coverage`: `Tests 490 passed (490)`, all files 97.21 %
  statements, 95.47 % branches, 97.37 % functions, 98.26 % lines.
  `churn-risk-view.ts` has 100 % lines and branches. The uncovered lines of the
  page and the block are the dialog's `onClose` handlers.
- `pnpm build`: `✓ built in 2.52s`, with Vite's existing chunk-size warning.
- `pnpm test:e2e`: `52 passed (1.5m)`, 6 of them F27: 390, 768, and 1280 px without
  horizontal overflow (page and record block), axe, the keyboard contact, and
  role access.
- `pnpm format:check`: `All matched files use Prettier code style!` It first
  failed on this Windows checkout because the working files had CRLF line
  endings while the index holds LF; renormalizing the checkout to the
  `.gitattributes` rule (`eol=lf`) fixed it with no repository change. The
  git-ignored `.claude/skills/` mirror then kept CRLF copies and failed the
  skills check until `pnpm skills:sync` regenerated it.
- `pnpm exec openspec validate f27-churn-risks --strict`:
  `Change 'f27-churn-risks' is valid`.
- Red: the API, view, Textarea, and route tests failed on assertions against
  stubs before the production code existed. The seller-once fix had its own
  Red (2 view tests and 1 route test failing on the duplicated label) before
  its Green.
- Expired session (added after the review): the route test passed at once,
  because the shared transport already ends the session on a 401. A temporary
  mutation that skipped `clearSessionToken()` in `src/shared/lib/api/client.ts`
  made it fail with `expected '/clientes-em-risco' to be '/entrar'`; the
  mutation was reverted and the Green needed no production code.
- After merging `main` (F21 contracts, PR #14; conflicts only in the DESIGN.md
  status table and the changes index, both sides kept): `pnpm format:check`
  clean; `pnpm verify` with `Test Files 48 passed (48)`,
  `Tests 519 passed (519)`, and openspec
  `Totals: 12 passed, 0 failed (12 items)`; `pnpm test:coverage` with
  97.27 % statements, 95.37 % branches, 97.53 % functions, 98.35 % lines;
  `pnpm build` passed;
  `pnpm test:e2e` with `55 passed (1.2m)`, and `56 passed (1.2m)` after the
  1024 px fix below, with the other gates unchanged.
- Responsive sweep of every portal screen and role at 390, 768, 1024, and
  1280 px (review of the pull request): at 1024 px the seven-column table sat
  beside the portal menu, broke words inside its cells, and overflowed the
  page by 7 px. Red: the e2e at 1024 px expected the cards and failed with
  `element(s) not found`. Green: a new `xl` breakpoint of `DataTable`, used by
  the list, so the table starts at 1280 px; the F27 e2e then passed at the four
  widths (`7 passed`).
- The same sweep found Meus pedidos (F09) overflowing at 1024 px for the same
  reason. Fixed here at the PM's request: its spec and e2e gained 1024 px (Red:
  `Received: 59` px of overflow), and it uses the `xl` breakpoint too (Green:
  `9 passed`). Every gate then passed again, `pnpm test:e2e` with
  `57 passed (1.2m)`.
- Browser check against the local backend (Docker Postgres, sample churn
  data), keyboard only:
  - manager at 390, 768, and 1280 px: overflow 0 and axe clean;
  - band changed by keyboard to `?faixa=HIGH`;
  - contact recorded by keyboard, shown as "06/12/2026 às 14:54 · Fernanda
    Cavalcanti";
  - finance sees no "Marcar contato"; the seller is refused on the page;
  - seller record of C0066 shows "Alto · Sem compras há mais de 60 dias ·
    Calculado em 30/11/2026" and, after the contact, "Contato registrado em
    06/12/2026 às 14:54.";
  - after the fix, "Patrícia Lins" appears once in the list and the options.

## Related artifacts

- Proposal: `openspec/changes/f27-churn-risks/proposal.md`
- Specification: `openspec/changes/f27-churn-risks/specs/churn-risks/spec.md`
- Design: `openspec/changes/f27-churn-risks/design.md`
- Tasks: `openspec/changes/f27-churn-risks/tasks.md`
- Task: `docs/tasks/churn-risks/task.md`
- Backend counterpart: `f27-churn-risks` in `PTA-Squad-Matheus-Lins-Backend`
- ADR: Not applicable. The change adds a feature, a route, and a design-system
  component inside the existing feature and layer rules. The record slot
  repeats the composition F09 already uses (`src/app` composes features). It
  adds no dependency, changes no durable boundary (it consumes the backend
  contract as published), sets no new security or compatibility invariant
  (authorization stays in the API, RN-08), and settles no recurring
  disagreement. Every choice is local to the feature and reversible.

## Usage

Sign in as a manager or finance and choose "Clientes em risco" in the menu.
Filters can be shared as links, for example
`/clientes-em-risco?faixa=HIGH&segmento=Construtora`. A seller sees the risk on
the customer record and records the contact there.

## Implementation notes

- The ERP uses the seller name as the seller code. The portal keeps sending the
  code in `sellerCode` and only avoids repeating it in the label.
- The record shows only a confirmation after a contact: the customer detail
  carries no last contact, and adding one would change the backend contract.
- The illustrative prototype was left untouched.
- The decisions on who records contacts, the block for any band, the band
  selector, and the filter options were made by the developer from the task
  text and are recorded in the task. The PM confirmed them on 2026-12-06,
  after the Green, in the review of the pull request; that closed task 2.7 of
  the change (the PM checkpoint, which should have come before the Green).
