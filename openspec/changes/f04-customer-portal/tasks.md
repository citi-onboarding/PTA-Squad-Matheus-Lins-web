## 1. SDD

- [x] 1.1 Write proposal, portal-shell and customer-lookup specs, design, and tasks for F04 web (US-004, US-002, RN-01, RN-02, RN-08, RN-13)
- [x] 1.2 Run `pnpm exec openspec validate f04-customer-portal --strict`

## 2. Red

- [x] 2.1 Developer writes unit tests for the sync summary, time formatting, and customer view helpers
- [x] 2.2 Developer writes component tests through the real router with MSW for every spec scenario (search results, CNPJ term, Vendedor column, empty, search retry, open record, active, blocked, inactive, overdue, negative limit, 403, 404, record retry, sync header, never synced, status unavailable, ERP banner, ERP down before any sync, menus by role including finance and admin, results table on a wide screen, finance without Novo pedido, another user on the same tab, same user back with another role after Sair and without Sair, focus kept after Enter, usage above the limit, zero limit with debt)
- [x] 2.3 Developer writes `e2e/customer-portal.spec.ts` (keyboard search and record, axe, 390 px and desktop, drop-down menu) and updates the moved fixture route in the existing tests
- [x] 2.4 Add stubs with the final signatures so tests fail on assertions
- [x] 2.5 Run `pnpm test` and confirm the new tests fail

## 3. Green

- [x] 3.1 Implement the sync-status feature (schema, call, query, summary, indicator, banner)
- [x] 3.2 Implement the customer-lookup API layer, view helpers, search page, and record page
- [x] 3.3 Implement the portal layout and menu, the router changes, the `new-order` page access, and the default MSW handlers
- [x] 3.4 Run `pnpm test` and `pnpm test:e2e` and confirm every test passes

## 4. Refactor

- [x] 4.1 Remove duplication and clarify names without changing behavior
- [x] 4.2 Run `pnpm test` and `pnpm test:e2e` and confirm the suites stay green

## 5. Consolidation

- [x] 5.1 Check the seven acceptance criteria in the browser against the local API with seeded users, at 390 px and with the keyboard (Docker required)
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`
- [x] 5.3 Write `docs/changes/f04-customer-portal.md`, evaluate the ADR, and update the index
- [x] 5.4 Review with `citi-review-change` and against the task text, fix findings, and re-review

## 6. Second review round

### SDD

- [x] 6.1 Update the specs (negative limit in the results, Escape and outside click on the drop-down, design system and readable width on every page), proposal, and design D7
- [x] 6.2 Run `pnpm exec openspec validate f04-customer-portal --strict`

### Red

- [x] 6.3 Developer writes component tests: negative limit in cards, table, and record; Escape and outside click on the drop-down
- [x] 6.4 Developer writes shared component tests: controlled `Input` with type and autocomplete, `Button` with `type="submit"`
- [x] 6.5 Developer writes a generator test: the web token projection defines no named `--spacing-*` inside `@theme` and still matches its snapshot
- [x] 6.6 Developer writes e2e tests with axe: sign-in form width at 390 px and desktop, provisional and access-denied titles on one line
- [x] 6.7 Raise the `customer-portal.test.tsx` test timeout above the Testing Library wait; run the new tests and confirm they fail for the right reason

### Green

- [x] 6.8 Highlight the negative limit; close the drop-down with Escape and outside click
- [x] 6.9 Extend `Input` and `Button`, add `buttonClassName`; regenerate the token projection with `--sync` at the pinned mobile commit
- [x] 6.10 Move the sign-in page to the design system; use the shared components in the search and Novo pedido
- [x] 6.11 Run `pnpm test` and `pnpm test:e2e` and confirm every test passes

### Refactor

- [x] 6.12 Remove leftover copied styles and the incorrect "memory only" comment; keep the suites green

### Consolidation

- [x] 6.13 Write ADR 0002 and update `docs/changes/f04-customer-portal.md` and the ADR index
- [x] 6.14 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, `pnpm build`, and the manual check against the local API

## 7. Third review round: search while typing and layout across widths

### SDD

- [x] 7.1 Measure the portal at nine widths and update the specs (search while typing, clearing, previous results while loading, CNPJ on one line, tablet drop-down, structure filling the screen), proposal, and design D8
- [x] 7.2 Run `pnpm exec openspec validate f04-customer-portal --strict`

### Red

- [x] 7.3 Developer writes component tests: search while typing with a replaced URL and fewer calls than characters, clearing without Enter, previous results with "Atualizando resultados…" while the next load
- [x] 7.4 Developer writes e2e tests with axe: search without Enter at 390 px; side menu at the left edge and full height at 1920 and 2560 px; drop-down at 768 px and side menu at 1024 px; CNPJ on one line in the cards at 320 and 768 px
- [x] 7.5 Run the new tests and confirm they fail for the right reason

### Green

- [x] 7.6 Implement the debounced search, the replaced URL, and the kept previous results
- [x] 7.7 Make the shell full width with the drop-down below 1024 px and a full-height side menu at the left edge; make the card fields flow and keep the CNPJ on one line
- [x] 7.8 Run `pnpm test` and `pnpm test:e2e` and confirm every test passes

### Refactor

- [x] 7.9 Clarify names and remove duplication without changing behavior; keep the suites green

### Consolidation

- [x] 7.10 Update `docs/changes/f04-customer-portal.md` and run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, `pnpm build`, and the manual check at the nine widths
