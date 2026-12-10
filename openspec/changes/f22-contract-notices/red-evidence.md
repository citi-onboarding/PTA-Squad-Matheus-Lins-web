# F22 contract notices (web) — Red evidence

Run on 2026-12-09 (Windows, Node 26 with
`NODE_OPTIONS=--no-experimental-webstorage`). The API is simulated with the
backend contract of `f22-contract-notices`.

## Vitest + Testing Library + MSW

```text
pnpm exec vitest run src/app/contract-notices.test.tsx
```

Result: `Tests 13 failed | 1 passed (14)`. There is no banner, no notices
route and no handling yet:

- `Unable to find an element with the text: 1 contrato precisa de aviso`, and
  the same for 2 and 3 contracts (the banner);
- `expected 0 to be greater than 0`: the empty-queue case, because no request
  reaches `/contract-notices`;
- `Unable to find role="heading" and name "Avisos de contrato"`;
- `Unable to find role="list" and name "Avisos de contrato"` (5 cases: order,
  overdue, handling, note, failure);
- `Unable to find an element with the text: Nenhum contrato precisa de aviso agora.`
  and `… Não foi possível carregar os avisos.`;
- `Unable to find role="heading" and name "Você não tem acesso a esta página"`:
  the route does not exist yet.

The passing case is "never requests the queue for a seller and shows no
banner". It asserts an absence, so it passes before the feature exists. It
stays as the guard that Green must not request the queue for other roles.

`pnpm typecheck`: exit 0.

## Playwright + axe at 390 px, keyboard only

```text
pnpm build
pnpm exec playwright test e2e/contract-notices.spec.ts --reporter=line
```

Result: `1 failed`.
`expect(locator).toBeVisible() failed … element(s) not found` at
`page.getByText("2 contratos precisam de aviso")`.

## Layout defect found in the browser check (task 5.1)

The local API check with fictional data showed the table squeezed beside the
portal menu:

- at 768 px the customer name broke letter by letter, the number became
  "CF- / FIC- / 002", and the action button took three lines;
- at 1280 px the number still broke ("CF-FIC- / 002"), and so did the state
  and the button.

Two Playwright cases were added (cards at 768 px; number, state and action on
one line at 1280 px):

```text
pnpm build
pnpm exec playwright test e2e/contract-notices.spec.ts --reporter=line
```

Result: `2 failed, 1 passed`.

- 768 px: `expect(locator).toBeVisible() failed` for
  `getByRole('list', { name: 'Avisos de contrato' })`. The table replaces the
  cards from 768 px.
- 1280 px: `expect(received).toBe(expected)`, `Expected: 1`, `Received: 2`:
  "CF-E2E-002" takes two lines.
- The 390 px keyboard case still passes.

## Review corrections (task 6.2)

```text
pnpm exec vitest run --maxWorkers=2 src/app/contract-notices.test.tsx
```

Result: `Tests 2 failed | 15 passed (17)`.

- "shows the access message without a retry when the API refuses the queue":
  `Unable to find an element with the text: Você não tem acesso a esta página`.
  A 403 shows the generic error and "Tentar novamente".
- "explains the note limit when the API refuses the note":
  `Unable to find an element with the text: A nota pode ter até 500 caracteres.`.
  A 400 shows the generic error.
- "shows no banner when the queue cannot be read" passes already: the banner
  renders nothing on an error. It stays as the guard of the new scenario.

A first run with the default workers did not finish within 5 minutes and was
interrupted by a session restart; the run above uses `--maxWorkers=2`.
