---
change_id: f04-customer-portal
date: 2026-11-30
status: in-progress
owners: [thiagoac07]
tags: [f04, us-004, us-002, rn-01, rn-02, rn-08, rn-13, portal, customers]
related_adrs: [0002]
openspec_change: openspec/changes/f04-customer-portal/
---

# Portal structure and customer search and record screens

## Objective

Let a seller find a customer from a phone or a computer and see at once whether the customer can buy and how much (F04, US-004, RN-01, RN-02, RN-13), inside a common portal structure that shows when the ERP data was last synchronized and warns when the ERP is down (US-002).

## Change made

- **New feature `sync-status`** (`src/features/sync-status`): Zod schema and call for `GET /sync/status`, a query refetched every 5 minutes, `summarizeSync` (oldest `lastSuccessAt`, ERP down when any `lastResult` is `FAILURE`), the header `SyncIndicator`, and the `ErpDownBanner`. Both components share one query through `useSyncSummary`.
- **Feature `customer-lookup` extended** without touching the fixture preview files:
  - Zod schemas and calls for `GET /customers?q=` and `GET /customers/:code`, and query options keyed by the session token plus the term or code, with `retry: false`;
  - view rules in `lib/customer-view.ts` (status labels and tones, the Novo pedido restriction, usage percent with the real value above 100 or "Sem limite de crédito" for a zero limit with debt, while only the bar is capped, CNPJ formatting);
  - `CustomerSearchPage`, `CustomerResults` (a semantic table from 1280 px, labelled cards below, chosen with the new shared `useMediaQuery`), `CustomerRecordPage`, `CustomerCreditBox`, `OverdueReceivables`, and a small `FieldList` for label and value pairs.
- **Portal structure in `src/app/portal`**: `PortalLayout` (header with sync indicator, user name, and Sair; ERP banner; menu; page) and `PortalMenu` (items filtered with `canAccess`, a "Menu" button with `aria-expanded` below `md`).
- **Auth (F01) adjustments**:
  - `ProtectedLayout` now takes a required render prop `children(user)` and no longer renders its own header;
  - `role-access.ts` gains the `new-order` page (SELLER, MANAGER);
  - `SignOutButton`, `RequireRole`, and `UnderConstructionPage` use Midnight Radiance tokens instead of `zinc` colors, which failed AA contrast on the dark canvas.
- **Router**:
  - `/clientes` and `/clientes/:code` under `RequireRole page="customers"`, through `src/app/routes/customer-routes.tsx`, which reads `?q=`, `:code`, and the session user and passes `sessionKey` (the session token), `showSeller`, and `canOrder` as props, so the customer feature never imports auth;
  - provisional `/pedidos/novo` (new-order page);
  - the fixture preview moves from `/clientes/C0016` to `/design-system/ficha`.
- `src/shared/lib/format-recife.ts`: date and time in America/Recife (`30/11/2026 às 14:00`, `20/11/2026`).
- Default MSW handlers for `/sync/status` and `/customers`, so route tests that do not care about them run under `onUnhandledRequest: "error"`.
- **Second review round** (design D7):
  - `CustomerResults` shows a negative available limit in the `error` color with "Acima do limite"; `CustomerCreditBox` shows the large negative amount in the `error` color;
  - `PortalLayout` closes the drop-down with Escape (focus back on "Menu") and with a press outside it;
  - the shared `Input` accepts `value`, `onChange`, `type`, `autoComplete`, `required`, and `placeholder`; `Button` accepts `type="submit"`; `buttonClassName` in `src/shared/components/button-styles.ts` styles links and header buttons; the search, Novo pedido, Menu, Sair, and the sign-in page use them instead of copied classes;
  - the sign-in page (F01) renders the design system (`Card`, `Input`, `Button`, `Alert`) on the dark canvas, with the same fields, messages, and redirects;
  - `scripts/sync-design-tokens.mjs` writes the spacing tokens as `--space-*` in `:root`, outside `@theme`, and `tokens.generated.css` is regenerated at the same pinned mobile commit (ADR 0002);
  - `src/app/customer-portal.test.tsx` allows 15 s per test, above the 5 s Testing Library wait.
- **Third review round** (design D8):
  - `CustomerSearchPage` searches 300 ms after the last change of the field and at once on Enter or Buscar; `CustomerSearchRoute` replaces `?q=` instead of pushing a history entry; the search query keeps the previous results of the same session as placeholder data while the next load, with the status "Atualizando resultados…";
  - `PortalLayout` drops its centred `max-w-[100rem]` box, so the header and the side menu reach the screen edges; the side menu becomes the drop-down below `lg` (1024 px) instead of `md` (768 px);
  - the result cards lay their fields out with `repeat(auto-fit, minmax(9.5rem, 1fr))` and keep the CNPJ on one line.

## Resulting behavior

- Every internal page shows "Sincronizado com o ERP em [data e hora]" with the oldest successful sync; "Ainda não sincronizado com o ERP" when an entity never synced; "Sincronização indisponível" when the status cannot be read, without blocking the page.
- When the latest attempt of any entity failed, the header shows an alert icon named "ERP fora do ar" and the page shows "O ERP está fora do ar. Você está vendo os dados de [data e hora]". Before any successful sync, the banner reads "O ERP está fora do ar. Ainda não há dados sincronizados do ERP."
- The menu shows only the role's pages (seller: Clientes; manager: Painel, Clientes, Contratos; finance: Painel, Clientes; admin: Administração). At 390 px it is a drop-down opened by the "Menu" button; Sair stays visible in the header at every width.
- `/clientes` opens with the whole portfolio; a search by name, code, or CNPJ (with or without punctuation) sends the term unchanged and keeps it in `?q=`. Each result shows code, legal name, CNPJ, city/UF, status, and available limit; Vendedor appears only for manager and finance. From 1280 px the results are a table with column headers (the legal name links to the record); below 1280 px they are labelled cards with the same fields. No width scrolls the page horizontally.
- `/clientes/:code` shows the status badge, code and CNPJ, segment, city/UF, seller, the credit box (available limit, "Limite − em aberto − vencido = disponível", the visible "N% do limite utilizado" with its usage bar, the four amounts in reais), and the overdue receivables (number, installment, due date, days overdue, amount) or "Nenhum título vencido".
- A negative available limit shows "Cliente acima do limite". The usage text keeps the real value (for example "120% do limite utilizado") while the bar is full; a zero limit with debt shows "Sem limite de crédito".
- Finance sees no Novo pedido (it does not create orders, PRD 4.2).
- Novo pedido is a link to `/pedidos/novo?cliente=<code>` for Ativo; for Bloqueado or Inativo it is a disabled button described by the reason ("Cliente bloqueado: novos pedidos não são permitidos.", "Cliente inativo: novos pedidos não são permitidos.").
- Search results and records are cached per session: a new sign-in in the same tab, even by the same user with another role, requests them again, and Sair discards every cached API response (RN-08).
- Submitting a search keeps the focus in the search field, so Tab continues to the results.
- A negative available limit reads "-R$ 5.085,96" in red with "Acima do limite" in the cards and the table, and the record shows its large amount in red next to "Cliente acima do limite".
- Escape closes the drop-down menu and returns the focus to the "Menu" button; a click outside it closes it.
- The sign-in page uses the portal design system; its form is 384 px wide on a desktop and fills the 390 px screen minus its margins.
- `max-w-sm` and `max-w-xl` have Tailwind sizes again (24 rem and 36 rem instead of 12 px and 32 px), so the sign-in form and the provisional and access-denied pages are no longer squeezed.
- Loading shows "Carregando…"; no results shows "Nenhum cliente encontrado"; 403 shows "Você não tem acesso a este cliente"; 404 shows "Cliente não encontrado"; network or 5xx shows an error with "Tentar de novo", which repeats the request.
- The search runs while typing, 300 ms after the last change, and lists the whole portfolio again when the field is cleared, without Enter; Enter and Buscar still search at once. The previous results stay on screen with "Atualizando resultados…" while the next load, and the focus stays in the field. The URL keeps the term without one history entry per pause.
- The side menu starts at the left edge of the screen and reaches its bottom at every width from 1024 px; the header spans the full width. Below 1024 px, phones and tablets get the drop-down menu and use the full width.
- The cards show their fields in one column at 320 px and in four or five on wide cards, and no CNPJ is split across lines.

## Impact

- **Routes**: new `/clientes` (search, replacing the provisional page), `/clientes/:code`, and `/pedidos/novo` (provisional until the new-order task). The fixture preview is now at `/design-system/ficha`; `/clientes/C0016` opens the real record.
- **Session shell**: every internal page renders `PortalLayout`. The F01 header is gone; Sair keeps its position in the header and now discards every cached API response (`queryClient.clear()` in `useSignOut`, F01), not only the session query.
- **API calls**: every internal page reads `GET /sync/status` every 5 minutes; the customer pages read `GET /customers` and `GET /customers/:code`. These require the backend F04 change (PR #11, merged); no backend change here.
- **Tests**: route tests now receive default `/sync/status` and `/customers` handlers; `e2e/auth.spec.ts` also answers them. The fixture preview tests only changed their URL.
- **Bundle**: about 17 kB more minified JavaScript; the existing warning about a chunk over 500 kB was already present on `main` (530.50 kB before, 547.55 kB after).
- **Design tokens**: the spacing tokens move from `--spacing-*` in `@theme` to `--space-*` in `:root` (ADR 0002). No web code used the named spacing utilities; the mobile JSON and the web snapshot are unchanged. The 404 and route-error pages keep their colors; another task moves them to the design system.
- **Search requests**: one request per pause in typing, not per character; an empty field reuses the cached portfolio while it is fresh (60 s).
- **Layout breakpoints**: the side menu appears from 1024 px instead of 768 px; tablets in landscape at 1024 px keep it.
- **Environment and compatibility**: no new environment variable or dependency.

## Validations executed

- `pnpm exec openspec validate f04-customer-portal --strict` → `Change 'f04-customer-portal' is valid`.
- `pnpm verify` (typecheck, lint, test, `openspec validate --all --strict`, skills check) → exit 0; `Test Files 30 passed (30)`, `Tests 192 passed (192)`; `Totals: 4 passed, 0 failed (4 items)`.
- `pnpm test:coverage` → exit 0; `Tests 192 passed (192)`; `All files | 97.55 | 95.44 | 97.15 | 98.37`. In earlier local runs, while the machine was loaded by other applications (about 4× the usual duration), 5 timing-sensitive tests (in auth-flow, customer-portal, and commercial-workspace) timed out with the default worker count; they passed in isolation and with `--maxWorkers=2`.
- `pnpm test:e2e` → `13 passed`, including `e2e/customer-portal.spec.ts` (search by CNPJ with Enter, focus kept in the field, the result reached with Tab and opened with Enter, at 390 px with cards and at 1280 px with the table, with axe and no horizontal scroll; drop-down menu at 390 px opened with Enter and its items reached with Tab).
- `pnpm build` → `tsc --noEmit` and `vite build` succeeded (`✓ built in 385ms`).
- `prettier --check` on every changed and new file → `All matched files use Prettier code style!`. The repository-wide `pnpm format:check` flags 52 files that are not part of this change; they only have CRLF line endings from the local Windows checkout (`core.autocrlf=true`), and none of this change's files is among them.
- **Manual check against the real local API** (backend `main` in Docker, seeded users, 120 synchronized customers), scripted with Playwright at 390 px using only the keyboard, plus desktop for manager and finance:
  - seller lands on `/clientes` with her 28 customers; the header shows "Sincronizado com o ERP em 28/11/2026 às 13:52"; no Vendedor; no axe violation; no horizontal scroll;
  - search by masked CNPJ, by code, and by name finds the customer and keeps `?q=`; a term without matches shows "Nenhum cliente encontrado";
  - Tab reaches the result and Enter opens the record; credit equation, usage bar, overdue section, and an enabled Novo pedido that opens `/pedidos/novo?cliente=C0076`; no axe violation; no horizontal scroll;
  - another seller's customer shows the 403 text; `C9999` shows the 404 text; an aborted request shows "Tentar de novo", which reloads the record;
  - the Menu button opens with Enter (`aria-expanded="true"`), the seller menu is `["Clientes"]`, Sair is visible at 390 px;
  - manager menu `["Painel","Clientes","Contratos"]` and finance menu `["Painel","Clientes"]`, both see Vendedor and all 120 customers;
  - a Bloqueado (C0088) and an Inativo (C0096) customer show a disabled Novo pedido described by the exact reason; a negative limit (C0074) shows "Cliente acima do limite".
  - Results layout measured with the real portfolio for the manager (Playwright, `scrollWidth - innerWidth`): cards at 768, 1024, and 1279 px and a table at 1280 and 1440 px, all with 0 px of horizontal page overflow. The first table attempt from 768 px overflowed by 327 px, which set the 1280 px breakpoint.
  - The ERP-down banner and the never-synchronized text cannot be produced against a healthy ERP; they are covered by the component tests with MSW.
- **Manual check repeated after the PR review fixes** (commit `ce25fa4`, same local API and seeded users, scripted with Playwright): 22 of 22 checks passed:
  - at 390 px the results are cards; a search by code keeps `?q=`, the focus stays in the search field after Enter, Tab reaches the result, and Enter opens the record;
  - the credit box shows the usage text ("23% do limite utilizado"); no axe violation and no horizontal scroll at 390 px;
  - after Sair, the next user's search is requested again (search requests 2 → 3), and the manager sees Vendedor;
  - at 1280 px the results are a semantic table with the seven headers and 120 rows, with no axe violation and no horizontal scroll;
  - C0088 and C0096 show Novo pedido disabled with the exact reasons; C0074 shows "Cliente acima do limite" and the uncapped "139% do limite utilizado";
  - finance sees no Novo pedido and the menu `["Painel","Clientes"]`.
- **Second review round** (2026-12-01, Windows, 8 cores; backend `main` at `b19a9f3` in Docker after `pnpm sync:erp` and the seed):
  - Red: the 12 new component and unit tests and the 3 new e2e tests failed for the expected reasons (no alert color or "Acima do limite"; menu still open; missing `Input`/`Button` props and `buttonClassName`; `--spacing-sm` in `@theme`; sign-in form 0 px wide; "Novo pedido" title on 2 lines).
  - Green and Refactor: `pnpm typecheck` and `pnpm lint` clean; `vitest --maxWorkers=2` → `Tests 204 passed (204)`; `pnpm test:e2e` → `16 passed`; `pnpm build` passed; `pnpm format:check` → `All matched files use Prettier code style!`; `node scripts/sync-design-tokens.mjs --check` passed.
  - `pnpm test:coverage` → `Tests 204 passed (204)`, `All files | 97.43 | 95.37 | 97.22 | 98.42`. With the default worker count on a loaded machine, a second run timed out 2 sign-in tests in `auth-flow.test.tsx` (F01, 1 s Testing Library wait), and `pnpm verify` timed out `CW-02` in `commercial-workspace.test.tsx` (from PR #5); both files pass 5 of 5 in isolation and with `--maxWorkers=2`.
  - Manual check with Playwright and axe against the real local API: sign-in card 384 px wide (12 px before) with no axe violation, also with the wrong-password alert at 390 px; C0074 shows "-R$ 5.085,96" in red with "Acima do limite" in its card and table row (C0039 is the other negative customer), and the record shows the large amount in red; Escape and a click outside close the drop-down; "Painel" and "Você não tem acesso a esta página" fit on one line; the 1280 px table with 120 rows and the 390 px pages have no horizontal scroll and no axe violation; the ERP-down banner appeared with a simulated ERP outage (`ERP_BASE_URL` pointed to a closed port) and disappeared after the next sync.
- **Third review round** (2026-12-01, same machine and local API):
  - Red: the 3 new component tests (no search without Enter, no "Atualizando resultados…") and the 6 new e2e tests (URL unchanged without Enter; side menu at x = 160 and 480 px at 1920 and 2560 px; no drop-down at 768 px; CNPJ on 2 lines at 320 and 768 px) failed for the expected reasons.
  - Green and Refactor: `pnpm verify` → exit 0, `Tests 207 passed (207)`, `Totals: 4 passed, 0 failed (4 items)`; `pnpm test:e2e` → `22 passed`; `pnpm build` passed; `pnpm format:check` passed; `pnpm test:coverage` → `Tests 207 passed (207)`, `All files | 97.3 | 95.48 | 97.29 | 98.45` (one earlier run timed out `CW-02` from PR #5 on the loaded machine).
  - Manual check with Playwright and axe against the real local API at 320, 390, 600, 768, 1024, 1280, 1440, 1920, and 2560 px as manager: no horizontal scroll, no CNPJ on two lines, no card overflow, and no axe violation at any width; drop-down menu up to 768 px and side menu at x = 0 from 1024 px; cards up to 1024 px and the table from 1280 px. Typing "Recife" one key at a time sent one request and listed 3 customers with the focus kept in the field; clearing the field listed the 120 customers again from the fresh cache without a request.

## Related artifacts

- Rendered evidence (synthetic data, final implementation): [search at 1280 px](assets/f04-customer-portal/search-1280.png), [search at 390 px](assets/f04-customer-portal/search-390.png), [record at 1280 px](assets/f04-customer-portal/record-1280.png), [record at 390 px](assets/f04-customer-portal/record-390.png), and [blocked customer at 390 px](assets/f04-customer-portal/record-blocked-390.png). The images in `assets/f04/` belong to the fixture preview documented in `customer-lookup.md`.
- Proposal: [`proposal.md`](../../openspec/changes/f04-customer-portal/proposal.md)
- Specs: [`portal-shell`](../../openspec/changes/f04-customer-portal/specs/portal-shell/spec.md), [`customer-lookup`](../../openspec/changes/f04-customer-portal/specs/customer-lookup/spec.md)
- Design: [`design.md`](../../openspec/changes/f04-customer-portal/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/f04-customer-portal/tasks.md)
- ADR: [0002: Project the spacing tokens outside Tailwind's theme](../adr/0002-spacing-tokens-outside-tailwind-theme.md), because the token projection affects every page of the web client. The rest of the change composes a layout and displays API data inside the existing boundaries (`src/app` → `src/features` → `src/shared`, Zod at each feature endpoint, Midnight Radiance per ADR 0001); its local choices (cards instead of a table, Sair in the header, `retry: false`, the provisional new-order page) are reversible and recorded in `design.md`.

## Usage

1. Sign in at `/entrar`; a seller lands on `/clientes`, manager and finance reach it from the menu.
2. Type part of the name, the code, or the CNPJ and press Enter or Buscar; open a result with Enter or a click.
3. The fixture-only visual preview remains at `/design-system/ficha` without a session.

## Implementation notes

- `reais()` uses a no-break space; Testing Library collapses whitespace on screen but not in a string matcher, so `src/app/customer-portal.test.tsx` normalizes expected amounts with a local `money()` helper.
- `src/app/customer-portal.test.tsx` raises Testing Library's `asyncUtilTimeout` to 5 s for that file: each page waits for the session, the sync status, and its data through the real router, and under coverage instrumentation the first render exceeded the 1 s default.
- The login rate limit of the backend (F01) answers 429 after repeated sign-ins; scripted manual checks must pace their logins.
- The ERP sync time shown is the oldest of the three entities, which can be older than the customer data itself; it is the honest bound required by US-002.
- Known limitation from F01, out of this change: `createBrowserApiClient` clears the current token on any 401, so a late 401 from a request of a previous session can end a new session. It was found in the PR #6 review and is fixed by the `fix-stale-session-401` change (PR #7).
