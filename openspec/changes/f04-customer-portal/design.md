## Context

See `proposal.md` for motivation and the two specs for behavior. Current state:

- F01 (`src/features/auth`): `ProtectedLayout` gates internal pages and renders a simple header with the user's name and Sair. `RequireRole` and `role-access.ts` hold the PRD 4.2 page matrix. `useApiClient` provides the injected `ApiClient`, and `createBrowserApiClient` sends the Bearer token and clears it on 401.
- The F04 visual proposal (active change `customer-lookup`, PR #5) added:
  - Midnight Radiance tokens and `DESIGN.md`;
  - shared components in `src/shared/components` (`Button`, `Input`, `Alert`, `StatusBadge`, `LoadingIndicator`, `Card`, `CreditProgress`) and `reais` in `src/shared/lib/brl.ts`;
  - a fixture-only record (`CustomerLookup`) routed at `/clientes/C0016` outside the session, with the comment that it moves under `ProtectedLayout` when wired to the API.
- Backend contracts:
  - `GET /customers?q=` → `{ items: [{ code, legalName, cnpj, city, state, sellerCode, status, availableLimitCents }] }`;
  - `GET /customers/:code` → the item plus `segment`, `registeredAt`, `creditLimitCents`, `openAmountCents`, `overdueAmountCents`, `overdueReceivables[{ number, installment, amountCents, dueAt, daysOverdue }]`; a blank `q` answers 400, another portfolio 403, an unknown code 404;
  - `GET /sync/status` → `{ customers, products, receivables }`, each `{ lastSuccessAt, lastAttemptAt, lastResult }`.
- `src/shared/lib/datetime.ts` provides `parseAbsolute` for API instants.

## Goals / Non-Goals

**Goals:**

- One portal layout that every internal page renders, composed in `src/app` without feature-to-feature imports.
- API data validated with Zod in each feature; screens that render the real router in tests with MSW simulating only HTTP.
- Reuse of the Midnight Radiance components and of the proposal's record layout.

**Non-Goals:**

- Refreshing the customer from the ERP, the orders list, churn, and triage.
- Changing the fixture preview components beyond moving their route.

## Decisions

### D1. Feature `sync-status` (new)

- `types/sync-status.ts`: the Zod schema of `GET /sync/status`.
- `api/get-sync-status.ts`: the API call.
- `queries/sync-status-query.ts`: refetches every 5 minutes.
- `lib/sync-summary.ts`: `summarizeSync(status)` returns:
  - `{ state: "synced" | "never", dataAt: number | null, erpDown: boolean }`;
  - `dataAt` is the oldest `lastSuccessAt`, because the screen's data is at least that old;
  - `erpDown` is true when any `lastResult` is `FAILURE`.
- `src/shared/lib/format-recife.ts` (shared, because the record also formats due dates): `dd/MM/yyyy às HH:mm` and `dd/MM/yyyy` in America/Recife via `Intl`.
- `hooks/use-sync-summary.ts`: the query with `select: summarizeSync`, shared by the indicator and the banner.
- `components/sync-indicator.tsx` (header text and alert dot) and `components/erp-down-banner.tsx`. The banner shows the data time, or "Ainda não há dados sincronizados do ERP." when no entity has a successful sync yet. A failed request shows "Sincronização indisponível" and never blocks the page.

### D2. Feature `customer-lookup` (extended)

- `types/customer.ts`: Zod schemas for the search item and the detail, mirroring the backend contract (status enum `ACTIVE | BLOCKED | INACTIVE`, integer cents, ISO instants).
- `api/search-customers.ts` and `api/get-customer.ts`.
- `queries/customer-queries.ts` with keys `["customers", sessionKey, "search", q]` and `["customers", sessionKey, "detail", code]`. The API answers each session with the portfolio of its user and role (RN-08) and the app cache stays fresh for 60 s, so the key is the session token (kept in memory and in `sessionStorage` by F01, never logged), not the user id: a new sign-in, even by the same user with another role, never reuses the previous results. `useSignOut` also calls `queryClient.clear()`, so Sair leaves no API response in memory;
- `lib/customer-view.ts`:
  - status labels (Ativo, Bloqueado, Inativo) and badge tones;
  - the Novo pedido restriction text per status;
  - usage percent `(open + overdue) / limit`, never below 0 and never capped above 100 (DESIGN.md: never hide an over-limit value; only `CreditProgress` caps the bar), or `null` for a zero limit with debt, shown as "Sem limite de crédito";
  - due-date formatting in America/Recife.
- `components/customer-search-page.tsx`:
  - a `role="search"` form with the shared `Input` styling and a Buscar button; the page keeps its draft in sync with `?q=` without remounting (a `key` would drop the keyboard focus from the field after Enter);
  - the term in `?q=`;
  - results in `components/customer-results.tsx` (DESIGN.md "Responsive table/list"): a semantic table with column headers and the legal name as the record link from 1280 px, labelled cards with the same fields below it. `useMediaQuery` (`src/shared/lib/use-media-query.ts`) renders only one of them, so the accessibility tree never holds both; without `matchMedia` (jsdom) it reports the mobile layout. 1280 px replaces the provisional 768 px because, measured with the real 120-customer portfolio beside the 248 px sidebar, the seven columns overflowed the page by 327 px at 768, 71 px at 1024, and 0 at 1280;
  - the Vendedor field only when `showSeller` is true; the app passes it for MANAGER or FINANCE, so the feature does not import auth.
- `src/app/routes/customer-routes.tsx` reads `?q=` and `:code` from the router and the user from the session, and passes `sessionKey`, `showSeller`, and `canOrder` (`canAccess(role, "new-order")`, so finance sees no Novo pedido) as props.
- `components/customer-record-page.tsx` and its parts (`customer-credit-box.tsx`, `overdue-receivables.tsx`): the proposal's two-column layout (identity and receivables; credit box and actions), stacked at 390 px.
- The fixture components (`customer-lookup.tsx`, `customer-finance.tsx`, `customer-records.tsx`, fixtures) stay unchanged; their page moves to `/design-system/ficha`.

### D3. Portal layout in `src/app`

- `ProtectedLayout` (auth) takes a required render prop `children(user)` instead of rendering the F01 header; the app passes `PortalLayout`, so the auth feature stays unaware of the portal structure.
- `src/app/portal/portal-layout.tsx` renders:
  - the header (brand, `SyncIndicator`, user name, `SignOutButton`), with Sair visible at every width;
  - `ErpDownBanner`;
  - the side menu, and the `<Outlet />`.
- `src/app/portal/portal-menu.tsx`:
  - the menu items come from a list of `{ path, label, page }` filtered with `canAccess(role, page)` from `role-access.ts`;
  - below `md`, a "Menu" button with `aria-expanded` and `aria-controls` toggles the list; from `md` up, the list is always visible.
- `src/app/router.tsx`:
  - `/clientes` → search, `/clientes/:code` → record, both under `RequireRole page="customers"`;
  - `/pedidos/novo` → `UnderConstructionPage "Novo pedido"` under a new `new-order` page (SELLER, MANAGER) in `role-access.ts`;
  - `/design-system/ficha` → the fixture preview.

### D4. Error mapping

| API answer        | Search                                            | Record                               |
| ----------------- | ------------------------------------------------- | ------------------------------------ |
| loading           | `LoadingIndicator`                                | `LoadingIndicator`                   |
| 200 with no items | "Nenhum cliente encontrado"                       | Not applicable                       |
| 403               | Not applicable (sellers only see their portfolio) | "Você não tem acesso a este cliente" |
| 404               | Not applicable                                    | "Cliente não encontrado"             |
| network or 5xx    | error + "Tentar de novo"                          | error + "Tentar de novo"             |
| 401               | session ends (F01)                                | session ends (F01)                   |

### D5. Tests

- **Unit:** `summarizeSync`, the time and date formatting, and `customer-view`.
- **Component** (`src/app/customer-portal.test.tsx`): the real routes and providers with a session token, MSW handlers for `/auth/me`, `/sync/status`, `/customers`, and `/customers/:code`, one test per spec scenario (results, empty, active, blocked, inactive, overdue, negative limit, 403, 404, network retry, sync header, ERP banner, menus by role, Vendedor column).
- `src/shared/testing/msw/handlers.ts` gains default handlers for `/sync/status` and `/customers`, so existing route tests (F01) keep running under `onUnhandledRequest: "error"`.
- **Playwright** (`e2e/customer-portal.spec.ts`): `page.route` answers the API; keyboard search and record at 390 px and desktop, axe, no horizontal scroll, and the drop-down menu at 390 px. `e2e/auth.spec.ts` also answers `/sync/status` and `/customers`.
- **Manual check** against the real local API with seeded users.

### D6. ADR

Not expected for the layout composition and data display, which follow the existing architecture and `DESIGN.md` (web ADR 0001). The token projection change in D7 affects every page of the web client, so it gets ADR 0002.

### D7. Second review round

- **Negative available limit.** The results (card field and table cell) show the amount in the `error` color followed by the visible text "Acima do limite", so the state is not conveyed by color alone (DESIGN.md). The record's large available amount also takes the `error` color when negative; the existing "Cliente acima do limite" alert stays.
- **Drop-down menu.** While open, `PortalLayout` listens for Escape (closes and focuses the "Menu" button) and for a pointer press outside the menu and its button (closes). Rejected: a Radix menu, because the list is navigation links, not a menu widget, and the current disclosure pattern already passes axe.
- **Design-system components instead of copied styles.**
  - `Input` accepts optional `value`, `onChange(value)`, `type` (`text`, `search`, `email`, `password`), `autoComplete`, `required`, and `placeholder`; without them it keeps its current uncontrolled behavior, so the catalog does not change.
  - `Button` accepts `type` (`button` by default, or `submit`).
  - `buttonClassName(variant)` exposes the button styles for a router link that must look like a button (Novo pedido), so `src/shared` does not import the router.
  - The search form, Novo pedido, the header's Menu and Sair buttons, and the sign-in page use them. `buttonClassName` lives in `src/shared/components/button-styles.ts`, because a component file may only export components (Fast Refresh lint rule).
  - The 404 and route-error pages stay as they are: another task of the team moves them to the design system.
- **Sign-in page in the design system.** The F01 page keeps its fields, labels, messages, and redirects, and renders the shared `Card`, `Input`, `Button`, and `Alert` on the dark canvas.
- **Token projection (ADR 0002).** Tailwind 4 resolves `max-w-<name>` from `--spacing-<name>` before its container sizes, so the generated `--spacing-sm: 12px` and `--spacing-xl: 32px` shrank `max-w-sm` and `max-w-xl`. `scripts/sync-design-tokens.mjs` now writes the spacing tokens as `--space-<name>` in a `:root` block outside `@theme`; Tailwind's 4 px spacing scale, which DESIGN.md already uses (`p-4` = 16 px = `md`), stays the utility scale. The snapshot and its provenance stay pinned to the same mobile commit; only the projection changes. Rejected: renaming the tokens in mobile (the canonical JSON is right; the collision is a web adapter concern, as ADR 0001 says), and replacing each `max-w-*` with arbitrary values (leaves the trap for the next screen).
- **Test timeouts.** `src/app/customer-portal.test.tsx` gives its tests a 15 s timeout, above the 5 s wait of Testing Library, so a slow machine reports the missing element instead of a generic test timeout.

### D8. Third review round: search while typing and layout across widths

- **Search while typing.** `CustomerSearchPage` keeps the draft and, through an effect, calls `onSearch(draft.trim())` 300 ms after the last change when it differs from the term in the URL; Enter and Buscar call it at once (the pending timer then finds nothing to do). The draft is reset from the URL only when the URL term differs from the trimmed draft, so a trailing space being typed is not erased. `CustomerSearchRoute` writes `?q=` with `replace: true`, so the history does not get one entry per pause. The search query uses `placeholderData: keepPreviousData`; while `isPlaceholderData` is true the page keeps the list and shows a `role="status"` "Atualizando resultados…". Rejected: searching on every keystroke (one request per character against the API), and a minimum term length (a single digit is a valid code prefix).
- **Shell across widths** (measured at 320, 390, 600, 768, 1024, 1280, 1440, 1920, and 2560 px with the real portfolio):
  - the shell drops its centred `max-w-[100rem]` box, which left 160 px at 1920 and 480 px at 2560 on each side of the header and the side menu; the header and the menu now reach the edges, and each page keeps its own fluid `max-w-6xl` content centred beside the menu (DESIGN.md "reading-friendly width");
  - the drop-down replaces the side menu below `lg` (1024 px) instead of `md` (768 px): at 768 px the 248 px menu left 464 px of content and split the CNPJ in the cards. DESIGN.md allows the provisional 768 px point to follow content;
  - the side menu stretches with the grid row, so it starts at the left edge and reaches the bottom of the screen on short and long pages. Rejected for now: a sticky side menu, which nobody asked for and which would need its own scroll on short screens.
- **Cards.** The card fields use `grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr))` instead of fixed column counts, so they flow from one column at 320 px to four or five on wide cards, and the CNPJ value does not wrap (`whitespace-nowrap`); 9.5 rem fits a formatted CNPJ, so no column is narrower than its value.

## Risks / Trade-offs

- [The oldest sync time may look older than the customer data] → it is the honest bound for every datum on screen, as US-002 requires.
- [The table appears only from 1280 px] → narrower screens, including tablets and small laptops, get the cards, which keep every field; the breakpoint follows measured content as DESIGN.md allows.
- [The provisional `/pedidos/novo` page] → the new-order task replaces it.
- [The fixture preview stays reachable without a session] → it only shows synthetic data, as before.
