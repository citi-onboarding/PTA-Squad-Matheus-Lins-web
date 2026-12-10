---
change_id: f22-contract-notices
date: 2026-12-09
status: in-progress
owners: [thiagoac07]
tags: [f22, us-022, rn-08, rn-11, contracts]
related_adrs: []
openspec_change: openspec/changes/f22-contract-notices/
---

# Contract notices banner and page

## Objective

Show the manager, on every internal page, how many supply contracts need a
renewal notice, and let her mark each notice as handled, with who handled it
and when (task #39, F22, US-022, RN-11). It reads the paired backend change
`f22-contract-notices`.

## Change made

- **New code in the `contracts` feature:**
  - the types (`types/contract-notice.ts`);
  - the API calls (`api/contract-notices.ts`);
  - the query and mutation (`queries/contract-notice-queries.ts`);
  - the banner (`components/contract-notice-banner.tsx`);
  - the page (`components/contract-notices-page.tsx`);
  - the dialog (`components/handle-notice-dialog.tsx`);
  - the banner text (`noticeCountText` in `lib/contract-view.ts`).
- **Portal wiring:** `PortalLayout` renders the banner after the ERP-down
  banner, and the router adds `/contratos/avisos` under the `contracts` role
  guard (manager only).
- **One cached query** (`["contract-notices", session]`) feeds both the banner
  and the page. It is enabled only for the manager, so other roles never
  request it.
- **Layout:** the list is a `DataTable` that shows labelled cards below
  1280 px (`tableFrom="xl"`). The number, deadline, state and action never
  wrap. This was decided after the local API check showed the table squeezed
  at 768 and 1280 px.
- **Tests outside the feature:**
  - the MSW default handlers answer an empty queue;
  - five manager e2e specs (`auth`, `churn-risks`, `contracts`,
    `existing-screens-v2`, `midnight-radiance-2`) also route
    `contract-notices`, so the banner's request stays inside the simulated API.

## Resulting behavior

- **Banner:** the manager sees "1 contrato precisa de aviso" or "N contratos
  precisam de aviso", with "Ver avisos", on every internal page while the queue
  holds a contract. There is no banner with an empty queue, while loading, on
  error, or for other roles.
- **Page:** `/contratos/avisos` lists, in the API order (closest deadline
  first):
  - the customer;
  - the number;
  - the deadline (`dd/mm/aaaa`);
  - the state: "Avisar até dd/mm/aaaa" or "Prazo de aviso vencido", with the
    `/contratos` tones.

  It has loading, empty ("Nenhum contrato precisa de aviso agora."), and error
  states, with "Tentar novamente".

- **Marcar como tratado:**
  - it opens a dialog with an optional note; past 500 characters it shows the
    limit and disables "Confirmar";
  - **on 201:** the contract leaves the list, the banner count drops, the page
    confirms "Aviso do contrato N tratado por NOME em dd/mm/aaaa", and the
    focus returns to the heading;
  - **on 409:** the page says "Este aviso já foi tratado ou saiu da fila." and
    reloads the queue;
  - **other errors:** they stay in the dialog.
- **Access:** sellers, finance and administrators see "Você não tem acesso a
  esta página" on `/contratos/avisos`.
- **Screen and keyboard:** at 390 px and with the keyboard only, the banner,
  the list and the handling work without horizontal scrolling.

## Impact

- **Navigation:** one new route, `/contratos/avisos`, and a banner on every
  internal page for the manager.
- **API:** consumes the two new backend routes; no other request changes. The
  backend PR must merge first.
- **Security:** manager only in the portal, mirroring RN-08 on the API; other
  roles never request the queue.
- **Requests:** one extra request per session for the manager, with a 60 s
  `staleTime`.

## Validations executed

Run on 2026-12-09 (Windows, Node 26 with
`NODE_OPTIONS=--no-experimental-webstorage`).

| Command                                           | Result                                                                                 |
| ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm format:check`                               | `All matched files use Prettier code style!`                                           |
| `pnpm typecheck`, `pnpm lint`                     | exit 0                                                                                 |
| `pnpm exec vitest run --maxWorkers=2`             | `Test Files 62 passed (62)`, `Tests 717 passed (717)`                                  |
| `pnpm spec:validate`                              | `Totals: 17 passed, 0 failed (17 items)`                                               |
| `pnpm skills:check`                               | passed                                                                                 |
| `pnpm exec vitest run --coverage --maxWorkers=2`  | exit 0; `Tests 717 passed`; all files 95.08% statements                                |
| `pnpm build`                                      | exit 0                                                                                 |
| `pnpm test:e2e`                                   | exit 0, `114 passed (2.6m)` after routing `contract-notices` in the five manager specs |
| `openspec validate f22-contract-notices --strict` | `Change 'f22-contract-notices' is valid`                                               |

- **`pnpm verify` with default workers:** `Tests 5 failed | 712 passed`, in
  `admin`, `auth-flow` and `order-submission`: 4 × `Test timed out in 5000ms`
  and one navigation that had not finished. These are the known Windows worker
  timeouts. The same three files with `--maxWorkers=2` gave `Tests 90 passed`,
  and the whole suite passed with 2 workers. CI runs with its own workers.
- **The first full e2e run:** `1 failed, 113 passed`. The failure was the F13
  dashboard week field, typed as `0026-12-07`, unrelated to F22. Rerunning that
  spec twice gave one failure and one pass; after the routing change, the full
  suite passed.

**Browser check against the local API** (disposable database, fictional data,
with the paired backend):

- **390 px, keyboard only:** banner → "Ver avisos" → page → "Marcar como
  tratado" → note → "Confirmar". The confirmation read "Aviso do contrato
  CF-FIC-003 tratado por Fernanda Cavalcanti em 09/12/2026", and the banner
  went from 3 to 2.
- **The seller:** saw "Você não tem acesso a esta página" and no banner.
- **Horizontal overflow:** 0 at 390, 768 and 1280 px.

Screenshots (fictional data) are in
[assets/f22-contract-notices](assets/f22-contract-notices/).

## Related artifacts

- Task: [docs/tasks/contract-notices/task.md](../tasks/contract-notices/task.md)
- Proposal: [proposal.md](../../openspec/changes/f22-contract-notices/proposal.md)
- Specification:
  [specs/contracts/spec.md](../../openspec/changes/f22-contract-notices/specs/contracts/spec.md)
- Design: [design.md](../../openspec/changes/f22-contract-notices/design.md)
- Tasks: [tasks.md](../../openspec/changes/f22-contract-notices/tasks.md)
- Backend change: `f22-contract-notices` (backend repository).
- ADR: Not applicable.
  - **What changed:** a banner, a page and a dialog inside the `contracts`
    feature, with the existing components, query pattern and role guard.
  - **Why no trigger fires:** no new dependency, no new route pattern or
    boundary, and no design-system change.

## Usage

The manager signs in. The banner appears on every internal page while a
notice is pending; "Ver avisos" opens `/contratos/avisos`.

## Implementation notes

- The capability `contracts` is introduced by `f21-contracts`, which is not
  archived yet. Archive this change after it.
- Handled notices have no history screen (decided on 2026-12-09).
