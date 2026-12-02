## Why

The seller must find a customer from a phone or a computer and see at once whether the customer can buy and how much, without calling finance (F04, US-004, RN-01, RN-02, RN-08, RN-13). The customer API (backend F04) and the sign-in (F01) exist, but the portal only has provisional pages and a fixture-only preview of the customer record. Every screen also needs a common portal structure that shows when the ERP data was last synchronized and warns when the ERP is down (US-002).

## What Changes

- **Portal structure** for every internal page:
  - a header with "Sincronizado com o ERP em [data e hora]" (the oldest last successful sync of customers, products, and receivables) and an alert indicator when the ERP is down;
  - a banner "O ERP está fora do ar. Você está vendo os dados de [data e hora]" when the latest sync attempt of any entity failed;
  - a side menu by role that becomes a drop-down list at 390 px, plus Sair.
- **Customer search** at `/clientes`:
  - by part of the name, the code, or the CNPJ with or without punctuation; it opens with the whole portfolio and keeps the term in the URL (`?q=`);
  - results show code, legal name, CNPJ, city/state, status, and available limit, with a Vendedor column only for manager and finance.
- **Customer record** at `/clientes/:code`, in the proposal's layout:
  - the status highlighted, segment, city/state, seller, and limit, open, overdue, and available amounts in reais;
  - a credit box with "limite − em aberto − vencido = disponível" and a usage bar; a negative available limit as an alert;
  - overdue receivables with number, installment, due date, days overdue, and amount;
  - Novo pedido enabled only for an Ativo customer, disabled with the reason for Bloqueado or Inativo; the enabled button opens a provisional `/pedidos/novo?cliente=<code>` page until the new-order task.
- Loading, empty ("Nenhum cliente encontrado"), 403 ("Você não tem acesso a este cliente"), 404 ("Cliente não encontrado"), and network ("Tentar de novo") states.
- The fixture-only record preview moves from `/clientes/C0016` to `/design-system/ficha`, next to the design system catalog, because it would shadow the real `/clientes/:code`.
- Second review round:
  - a negative available limit is highlighted in the results (cards and table) with "Acima do limite", and in the record's credit box;
  - the drop-down menu closes with Escape (returning the focus to its button) and with a click outside;
  - the sign-in page (F01) moves to the design system, so every portal page shares it;
  - the web projection of the design tokens stops overriding Tailwind's named widths: `--spacing-sm` and `--spacing-xl` turned `max-w-sm` into 12 px and `max-w-xl` into 32 px, which squeezed the sign-in form and the provisional and access-denied pages. The canonical mobile `tokens.json` does not change.
- Third review round (product feedback on the running portal):
  - the search runs as the user types (300 ms after the last change) and lists the whole portfolio again when the field is cleared, keeping the previous results on screen while the next load; Enter and Buscar still search at once;
  - the portal structure fills the screen: the header and the side menu reach the screen edges on wide monitors, the side menu becomes the drop-down below 1024 px so tablets use the full width, and the cards keep each CNPJ on one line from 320 px.

### Out of scope

- The Atualizar button (task "Refresh the customer now"), the customer's portal orders list ("My orders"), churn risk and triage (sprint 3), and the new-order screen.
- Any backend change.

## Capabilities

### New Capabilities

- `customer-lookup`: searching the user's portfolio and reading a customer's status, credit, and overdue receivables from the portal API. It adds requirements next to the fixture presentation requirements of the active `customer-lookup` change.
- `portal-shell`: the common structure of every internal page: sync time, ERP-down warning, role menu, and sign-out.

### Modified Capabilities

None.

## Impact

- **Business:** completes US-004 in the portal; every later screen uses the portal structure; unblocks the new-order screen, "My orders", and "Refresh the customer now".
- **API contract:** consumes the existing `GET /customers`, `GET /customers/:code`, and `GET /sync/status`, validated with Zod at the feature boundary; no backend change. The portal calls only its own API (RN-14).
- **Security:** pages stay behind the F01 protected routes; portfolio rules stay in the API (RN-08); the screen only shows the API's 403.
- **Accessibility:** 390 px without horizontal scroll, keyboard navigation, labelled controls, status never shown by color alone, and axe checks in Playwright.
- **Repository:** extends `src/features/customer-lookup`, adds `src/features/sync-status`, composes the portal layout in `src/app`, reuses the Midnight Radiance components in `src/shared/components`, and adds default MSW handlers for the new routes.
- **Design system:** `scripts/sync-design-tokens.mjs` projects the spacing tokens as plain CSS variables outside Tailwind's `@theme` (ADR 0002); the shared `Input` and `Button` gain the props a real form needs, and the search, Novo pedido, and sign-in use them instead of copied styles.
- **Dependencies:** none added.
