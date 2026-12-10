## Context

- `src/features/contracts` (#21) has the API call, the Zod types, the labels
  and tones (`contractStatusLabel`, `contractStatusTone`,
  `formatCalendarDate`), and `ContractsPage`.
- `PortalLayout` renders `ErpDownBanner` above every page.
- `RequireRole` denies pages by role, and `contracts` is manager-only.

## Goals / Non-Goals

**Goals:**

- One query for the queue: the banner and the page read the same cached data,
  so marking a notice updates both.
- The #21 labels and tones, unchanged.

**Non-Goals:**

- Changing `/contratos` or the role map beyond the new page.

## Decisions

### D1. The notices live in the `contracts` feature

- The feature gains:
  - `api/contract-notices.ts`, with `listContractNotices` and
    `handleContractNotice`;
  - `types/contract-notice.ts`, with Zod schemas for the list and the 201
    answer;
  - `queries/contract-notice-queries.ts`, with the query key
    `["contract-notices", session]` and a mutation that invalidates it;
  - `components/contract-notice-banner.tsx`;
  - `components/contract-notices-page.tsx`.
- The page reuses `contractStatusLabel` and `contractStatusTone`.
- Rejected: a new feature. The capability is `contracts`, and features may not
  import each other.

### D2. The banner is rendered by the layout, enabled only for the manager

- `PortalLayout` (the `src/app` layer) reads the session and renders
  `<ContractNoticeBanner sessionKey={token} isManager={role === "MANAGER"} />`
  after `ErpDownBanner`. A feature may not import another feature, so the
  banner never reads the `auth` feature itself (citi-review-change finding,
  2026-12-09).
- The query is disabled unless `isManager`, so other roles never call the
  route. The banner renders nothing while loading, on error, or with zero
  items.
- It is an `Alert` with tone `warning` and a link "Ver avisos" to
  `/contratos/avisos`. The text is singular for one contract and plural for
  more.
- Rejected:
  - a banner inside the notices page only: the manager would have to remember
    to open it;
  - a count in the menu: the task asks for a banner at the top of the portal.

### D3. Handling through a modal with a note

- "Marcar como tratado" opens the shared `Modal`, which closes with its X
  button or Escape. Like `contact-dialog.tsx`, it has no separate "Cancelar"
  button. It holds:
  - the `Textarea` "Nota (opcional)". Past 500 characters, the error appears
    and the confirm button is disabled;
  - "Confirmar".
- **On 201:**
  1. the item leaves the cached queue;
  2. the query is invalidated;
  3. a `Toast` says "Aviso do contrato N tratado por NOME em dd/mm/aaaa";
  4. the focus returns to the page heading.

  The date comes from `handledAt`, read with `parseAbsolute` (`AGENTS.md`) and
  shown in the Recife calendar.

- **On 409:** an `Alert` on the page says "Este aviso já foi tratado ou saiu
  da fila.", and the queue is reloaded.
- **Other errors:** the dialog says "Não foi possível marcar o aviso. Tente
  novamente.".
- **On a 403 for the queue:** the page shows "Você não tem acesso a esta
  página", as `/contratos` does.
- Rejected: an inline confirm button per row. The note needs room, and a
  dialog keeps the list readable at 390 px.

### D4. Layout

- The list uses the shared `DataTable` from 1280 px (`tableFrom="xl"`), and
  labelled cards below.
- The number, the deadline, the state and the action never wrap. There is no
  horizontal scrolling.
- Rejected: the table from 768 px (`md`). The local API check showed it
  squeezed beside the portal menu, with names breaking letter by letter.

### D5. Route

`/contratos/avisos` is a sibling of `/contratos`, under
`RequireRole page="contracts"`, with the page title "Avisos de contrato". The
banner is the way to the page. A link on `/contratos` was considered during
design and dropped in Refactor: the spec does not ask for it.

### D6. The handling dialog has its own file

`handle-notice-dialog.tsx` holds the dialog (Refactor), as
`contact-dialog.tsx` does for churn contacts. The page keeps the list and the
messages. Rejected: one file for the page and the dialog, because it grew past
200 lines.

## Risks / Trade-offs

- [The banner adds a request on every page for the manager] → One cached query
  (`staleTime` 60 s), refetched after a handling. Other roles never request it.
- [The paired backend PR must merge first] → The web PR says so, and the MSW
  handlers follow the backend contract.
